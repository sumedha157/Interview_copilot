import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { resumeService } from '../services/resume.service';
import type { Resume } from '../types';
import { formatDate, formatFileSize, getErrorMessage } from '../utils';
import toast from 'react-hot-toast';
import {
  Upload, FileText, Trash2, Sparkles, AlertCircle,
  CheckCircle, Loader2, ChevronRight, X
} from 'lucide-react';

export function ResumePage() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const fetchResumes = async () => {
    try {
      const data = await resumeService.getResumes();
      setResumes(data);
    } catch {
      toast.error('Failed to load resumes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchResumes(); }, []);

  const handleFile = async (file: File) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx', 'doc'].includes(ext || '')) {
      toast.error('Only PDF and DOCX files are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File must be under 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const resume = await resumeService.upload(file);
      toast.success('Resume uploaded! Click Analyze to get AI insights.');
      setResumes((prev) => [resume, ...prev]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleAnalyze = async (resume: Resume) => {
    setAnalyzingId(resume.id);
    try {
      await resumeService.analyzeResume(resume.id);
      toast.success('Analysis complete!');
      navigate(`/resume/${resume.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await resumeService.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      toast.success('Resume deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Resume</h1>
        <p className="text-sm text-charcoal-500 mt-0.5">Upload your resume to get AI-powered analysis and personalized interview questions.</p>
      </div>

      {/* Upload area */}
      <div
        className={`border-2 border-dashed rounded-md p-10 text-center transition-colors ${
          dragOver
            ? 'border-emerald-500 bg-emerald-950/30 text-emerald-300'
            : 'border-charcoal-200 dark:border-charcoal-700 hover:border-emerald-500/60 dark:hover:border-emerald-500/60 bg-white dark:bg-charcoal-850'
        }`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-sage-500 animate-spin" />
            <p className="text-sm text-charcoal-600 dark:text-charcoal-300">Uploading and extracting text…</p>
          </div>
        ) : (
          <>
            <div className="w-12 h-12 bg-sage-100 dark:bg-emerald-950/80 rounded-full flex items-center justify-center mx-auto mb-4">
              <Upload className="w-6 h-6 text-sage-600 dark:text-emerald-400" />
            </div>
            <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-200 mb-1">
              Drop your resume here, or{' '}
              <button
                onClick={() => fileRef.current?.click()}
                className="text-sage-600 dark:text-emerald-400 hover:text-sage-700 dark:hover:text-emerald-300 underline cursor-pointer"
              >
                browse
              </button>
            </p>
            <p className="text-xs text-charcoal-400 dark:text-charcoal-400">PDF or DOCX · Max 10 MB</p>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.doc"
              className="hidden"
              onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
            />
          </>
        )}
      </div>

      {/* Resume list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="card animate-pulse h-20 bg-charcoal-100" />
          ))}
        </div>
      ) : resumes.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="w-10 h-10 text-charcoal-200 mx-auto mb-3" />
          <p className="text-sm text-charcoal-500">No resumes uploaded yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="section-title">Your Resumes</h2>
          {resumes.map((resume) => (
            <div key={resume.id} className="card flex items-center gap-4">
              <div className="w-9 h-9 bg-charcoal-100 dark:bg-charcoal-800 rounded flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-charcoal-500 dark:text-charcoal-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-100 truncate">{resume.original_filename}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  <span className="text-xs text-charcoal-400">{formatDate(resume.uploaded_at)}</span>
                  {resume.file_size && (
                    <span className="text-xs text-charcoal-400">{formatFileSize(resume.file_size)}</span>
                  )}
                  <span className="text-xs uppercase font-medium text-charcoal-400">{resume.file_type}</span>
                  {resume.has_analysis && (
                    <span className="badge badge-sage flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Analyzed
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {resume.has_analysis ? (
                  <button
                    onClick={() => navigate(`/resume/${resume.id}`)}
                    className="btn-secondary text-xs px-3 py-1.5"
                  >
                    View Analysis
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => handleAnalyze(resume)}
                    disabled={analyzingId === resume.id}
                    className="btn-primary text-xs px-3 py-1.5"
                  >
                    {analyzingId === resume.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {analyzingId === resume.id ? 'Analyzing…' : 'Analyze'}
                  </button>
                )}
                <button
                  onClick={() => handleDelete(resume.id)}
                  className="p-1.5 text-charcoal-300 hover:text-rose-500 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
