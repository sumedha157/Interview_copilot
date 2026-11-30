import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { resumeService } from '../services/resume.service';
import type { Resume } from '../types';
import { getErrorMessage } from '../utils';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Sparkles, User, Code2, Heart, GraduationCap,
  Briefcase, FolderGit2, TrendingUp, TrendingDown, BookOpen, Loader2
} from 'lucide-react';

function Tag({ label, color = 'default' }: { label: string; color?: 'sage' | 'sky' | 'amber' | 'default' }) {
  const cls = {
    sage: 'bg-sage-100 text-sage-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border dark:border-emerald-500/30',
    sky: 'bg-sky-100 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 dark:border dark:border-sky-500/30',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:border dark:border-amber-500/30',
    default: 'bg-charcoal-100 text-charcoal-600 dark:bg-charcoal-800 dark:text-slate-200 dark:border dark:border-charcoal-700',
  }[color];
  return <span className={`inline-block px-2.5 py-1 text-xs rounded font-medium ${cls}`}>{label}</span>;
}

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-sage-600" />
        <h3 className="section-title mb-0">{title}</h3>
      </div>
      {children}
    </div>
  );
}

export function ResumeAnalysisPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);

  useEffect(() => {
    if (!id) return;
    resumeService.getResume(Number(id))
      .then(setResume)
      .catch(() => toast.error('Resume not found'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleReanalyze = async () => {
    if (!resume) return;
    setReanalyzing(true);
    try {
      await resumeService.analyzeResume(resume.id);
      const updated = await resumeService.getResume(resume.id);
      setResume(updated);
      toast.success('Re-analysis complete!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setReanalyzing(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-6 h-6 animate-spin text-sage-500" />
    </div>
  );

  if (!resume) return (
    <div className="text-center py-16">
      <p className="text-charcoal-500 mb-4">Resume not found.</p>
      <Link to="/resume" className="btn-secondary">Back to Resumes</Link>
    </div>
  );

  const analysis = resume.analysis;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/resume')} className="btn-ghost p-2">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="page-title">{resume.original_filename}</h1>
            {!analysis && <p className="text-sm text-charcoal-500 mt-0.5">No analysis yet.</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleReanalyze}
            disabled={reanalyzing}
            className="btn-primary"
          >
            {reanalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {reanalyzing ? 'Analyzing…' : analysis ? 'Re-analyze' : 'Analyze Now'}
          </button>
          <Link to="/interview/config" className="btn-secondary">
            Start Interview
          </Link>
        </div>
      </div>

      {!analysis ? (
        <div className="card text-center py-16">
          <Sparkles className="w-10 h-10 text-charcoal-200 mx-auto mb-4" />
          <p className="text-charcoal-500 mb-4">Click "Analyze Now" to get AI-powered insights from your resume.</p>
        </div>
      ) : (
        <>
          {/* Overview */}
          {analysis.candidate_overview && (
            <Section icon={User} title="Candidate Overview">
              <p className="text-sm text-charcoal-600 leading-relaxed">{analysis.candidate_overview}</p>
            </Section>
          )}

          <div className="grid grid-cols-2 gap-5">
            {/* Technical skills */}
            {(analysis.technical_skills?.length ?? 0) > 0 && (
              <Section icon={Code2} title="Technical Skills">
                <div className="flex flex-wrap gap-2">
                  {analysis.technical_skills!.map((s) => <Tag key={s} label={s} color="sage" />)}
                </div>
              </Section>
            )}

            {/* Soft skills */}
            {(analysis.soft_skills?.length ?? 0) > 0 && (
              <Section icon={Heart} title="Soft Skills">
                <div className="flex flex-wrap gap-2">
                  {analysis.soft_skills!.map((s) => <Tag key={s} label={s} color="sky" />)}
                </div>
              </Section>
            )}
          </div>

          {/* Education */}
          {(analysis.education?.length ?? 0) > 0 && (
            <Section icon={GraduationCap} title="Education">
              <div className="space-y-3">
                {analysis.education!.map((edu, i) => (
                  <div key={i} className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-charcoal-700">{edu.degree}</p>
                      <p className="text-xs text-charcoal-500">{edu.institution}</p>
                    </div>
                    <div className="text-right">
                      {edu.year && <p className="text-xs text-charcoal-500">{edu.year}</p>}
                      {edu.gpa && <p className="text-xs text-charcoal-400">GPA: {edu.gpa}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Experience */}
          {(analysis.experience?.length ?? 0) > 0 && (
            <Section icon={Briefcase} title="Work Experience">
              <div className="space-y-4">
                {analysis.experience!.map((exp, i) => (
                  <div key={i}>
                    <div className="flex items-start justify-between mb-1">
                      <div>
                        <p className="text-sm font-semibold text-charcoal-700">{exp.title}</p>
                        <p className="text-xs text-charcoal-500">{exp.company}</p>
                      </div>
                      <span className="text-xs text-charcoal-400">{exp.duration}</span>
                    </div>
                    {exp.highlights && (
                      <ul className="space-y-1 mt-2">
                        {exp.highlights.map((h, j) => (
                          <li key={j} className="text-xs text-charcoal-600 flex gap-2">
                            <span className="text-sage-400 flex-shrink-0 mt-0.5">•</span>
                            {h}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Projects */}
          {(analysis.projects?.length ?? 0) > 0 && (
            <Section icon={FolderGit2} title="Projects">
              <div className="space-y-5">
                {analysis.projects!.map((proj, i) => (
                  <div key={i}>
                    <p className="text-sm font-semibold text-charcoal-700 mb-1">{proj.name}</p>
                    <p className="text-xs text-charcoal-600 mb-2">{proj.description}</p>
                    {proj.technologies && (
                      <div className="flex flex-wrap gap-1.5">
                        {proj.technologies.map((t) => <Tag key={t} label={t} color="amber" />)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Section>
          )}

          <div className="grid grid-cols-2 gap-5">
            {/* Strengths */}
            {(analysis.strengths?.length ?? 0) > 0 && (
              <Section icon={TrendingUp} title="Strengths">
                <ul className="space-y-2">
                  {analysis.strengths!.map((s, i) => (
                    <li key={i} className="text-sm text-charcoal-600 flex gap-2">
                      <span className="text-sage-500 flex-shrink-0">✓</span> {s}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Areas for improvement */}
            {(analysis.improvement_areas?.length ?? 0) > 0 && (
              <Section icon={TrendingDown} title="Areas for Improvement">
                <ul className="space-y-2">
                  {analysis.improvement_areas!.map((s, i) => (
                    <li key={i} className="text-sm text-charcoal-600 flex gap-2">
                      <span className="text-amber-500 flex-shrink-0">→</span> {s}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>

          {/* Suggested topics */}
          {(analysis.suggested_topics?.length ?? 0) > 0 && (
            <Section icon={BookOpen} title="Suggested Interview Prep Topics">
              <div className="flex flex-wrap gap-2">
                {analysis.suggested_topics!.map((t) => <Tag key={t} label={t} color="sky" />)}
              </div>
            </Section>
          )}

          {/* Overall assessment */}
          {analysis.overall_assessment && (
            <Section icon={Sparkles} title="AI Overall Assessment">
              <p className="text-sm text-charcoal-600 leading-relaxed">{analysis.overall_assessment}</p>
            </Section>
          )}
        </>
      )}
    </div>
  );
}
