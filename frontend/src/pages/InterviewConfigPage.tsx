import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { interviewService } from '../services/interview.service';
import { resumeService } from '../services/resume.service';
import { useAuth } from '../context/AuthContext';
import { getStoredSettings } from '../utils/settings';
import type { Resume, InterviewCategory, DifficultyLevel, InterviewConfig } from '../types';
import { getErrorMessage } from '../utils';
import toast from 'react-hot-toast';
import {
  Sparkles,
  Briefcase,
  Layers,
  BarChart,
  Clock,
  HelpCircle,
  FileText,
  Loader2,
  CheckCircle2,
  Target,
  X,
  Zap,
  Code2,
  Terminal,
  BookOpen,
} from 'lucide-react';

const POPULAR_SKILLS = [
  'React',
  'Python',
  'TypeScript',
  'Node.js',
  'FastAPI',
  'Docker',
  'SQL',
  'System Design',
  'Data Structures & Algorithms',
  'AWS',
  'PostgreSQL',
  'Kubernetes',
  'GraphQL',
  'Git',
  'Redis',
  'Java',
  'Go',
];

const CATEGORIES: { id: InterviewCategory; title: string; desc: string }[] = [
  { id: 'Technical', title: 'Technical Interview', desc: 'Core CS concepts, framework knowledge, architecture & debugging' },
  { id: 'HR', title: 'HR & Culture Interview', desc: 'Career background, motivation, work style & cultural alignment' },
  { id: 'Behavioral', title: 'Behavioral (STAR)', desc: 'Situational scenarios, past achievements, conflict resolution & leadership' },
  { id: 'Project-Based', title: 'Project-Based Interview', desc: 'Deep-dive into your past projects, system architecture & trade-offs' },
  { id: 'Coding', title: 'Problem Solving & Coding', desc: 'Algorithms, data structures, complexity analysis & logic' },
  { id: 'Mixed', title: 'Mixed Comprehensive', desc: 'Well-rounded interview combining technical, behavioral & project topics' },
];

const DIFFICULTIES: { id: DifficultyLevel; label: string; desc: string }[] = [
  { id: 'Beginner', label: 'Beginner / Entry Level', desc: 'Foundational concepts, basic syntax, entry-level interview standard' },
  { id: 'Intermediate', label: 'Intermediate / Mid-Level', desc: 'Practical scenarios, best practices, hands-on production experience' },
  { id: 'Advanced', label: 'Advanced / Senior Level', desc: 'Architecture, trade-offs, edge cases, scalability & leadership' },
];

export function InterviewConfigPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [creating, setCreating] = useState(false);

  const savedSettings = getStoredSettings();

  // Mode: 'role' (Practice for Target Job Role) vs 'skill' (Practice Specific Skill)
  const [practiceMode, setPracticeMode] = useState<'role' | 'skill'>(
    searchParams.get('skill') ? 'skill' : 'role'
  );

  const [jobRole, setJobRole] = useState(
    savedSettings.defaultJobRole || user?.target_role || 'Full Stack Developer'
  );
  const [category, setCategory] = useState<InterviewCategory>(
    (savedSettings.defaultCategory as InterviewCategory) || 'Technical'
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    (savedSettings.defaultDifficulty as DifficultyLevel) || 'Intermediate'
  );
  const [totalQuestions, setTotalQuestions] = useState(savedSettings.defaultQuestionCount || 5);
  const [durationMinutes, setDurationMinutes] = useState(savedSettings.defaultDurationMinutes || 30);
  const [selectedResumeId, setSelectedResumeId] = useState<number | undefined>(undefined);
  const [targetSkill, setTargetSkill] = useState<string>(
    searchParams.get('skill') || ''
  );
  const [skillFocusType, setSkillFocusType] = useState<'conceptual' | 'coding' | 'mixed'>('mixed');

  const userProfileSkills: string[] = (() => {
    if (!user?.skills) return [];
    try {
      const parsed = JSON.parse(user.skills);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return user.skills.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [];
  })();

  const selectedResume = resumes.find((r) => r.id === selectedResumeId);
  const resumeSkills: string[] = selectedResume?.analysis?.technical_skills || [];

  useEffect(() => {
    resumeService.getResumes()
      .then((data) => {
        setResumes(data);
        const resumeIdParam = searchParams.get('resume_id');
        if (resumeIdParam) {
          setSelectedResumeId(Number(resumeIdParam));
        } else if (data.length > 0) {
          setSelectedResumeId(data[0].id);
        }
      })
      .catch(() => toast.error('Failed to load resumes'))
      .finally(() => setLoadingResumes(false));
  }, [searchParams]);

  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();

    if (practiceMode === 'role') {
      if (!jobRole.trim()) {
        toast.error('Please specify a target job role');
        return;
      }
    } else {
      if (!targetSkill.trim()) {
        toast.error('Please select or type a skill you want to practice');
        return;
      }
    }

    setCreating(true);
    try {
      const payload: InterviewConfig = practiceMode === 'role'
        ? {
            job_role: jobRole.trim(),
            category,
            difficulty,
            total_questions: Number(totalQuestions),
            duration_minutes: Number(durationMinutes),
            resume_id: selectedResumeId,
            target_skill: undefined,
          }
        : {
            job_role: `${targetSkill.trim()} Practice`,
            category: 'Technical',
            difficulty,
            total_questions: Number(totalQuestions),
            duration_minutes: Number(durationMinutes),
            resume_id: undefined,
            target_skill: targetSkill.trim(),
            skill_focus_type: skillFocusType,
          };

      const response = await interviewService.createInterview(payload);

      toast.success(
        practiceMode === 'skill'
          ? `Starting skill practice session on ${targetSkill.trim()}!`
          : `Starting interview session for ${jobRole.trim()}!`
      );
      navigate(`/interview/room/${response.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="page-title">Configure Mock Interview</h1>
        <p className="text-sm text-charcoal-500 mt-1">
          Customize your practice session. Choose whether to prepare for a complete job role or drill into a single skill.
        </p>
      </div>

      <form onSubmit={handleStartInterview} className="space-y-6">
        {/* Practice Mode Switcher: Job Role vs Specific Skill */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-charcoal-700 dark:text-slate-200 uppercase tracking-wider block">
            Choose Practice Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setPracticeMode('role')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                practiceMode === 'role'
                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-950/40 ring-2 ring-emerald-500 shadow-sm'
                  : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600'
              }`}
            >
              <div className={`p-2.5 rounded-lg shrink-0 ${practiceMode === 'role' ? 'bg-emerald-600 text-white' : 'bg-charcoal-100 dark:bg-charcoal-800 text-charcoal-600 dark:text-slate-300'}`}>
                <Briefcase className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-charcoal-800 dark:text-white">Target Job Role</span>
                  {practiceMode === 'role' && <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />}
                </div>
                <p className="text-xs text-charcoal-500 dark:text-slate-300 leading-relaxed">
                  Mock interview covering the full scope of a role (e.g. Frontend Engineer, DevOps, Backend Developer).
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setPracticeMode('skill')}
              className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3.5 ${
                practiceMode === 'skill'
                  ? 'border-emerald-500 bg-emerald-500/10 dark:bg-emerald-950/40 ring-2 ring-emerald-500 shadow-sm'
                  : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600'
              }`}
            >
              <div className={`p-2.5 rounded-lg shrink-0 ${practiceMode === 'skill' ? 'bg-emerald-600 text-white' : 'bg-charcoal-100 dark:bg-charcoal-800 text-charcoal-600 dark:text-slate-300'}`}>
                <Target className="w-5 h-5" />
              </div>
              <div className="space-y-0.5 flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-charcoal-800 dark:text-white">Specific Skill Practice</span>
                  {practiceMode === 'skill' && <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />}
                </div>
                <p className="text-xs text-charcoal-500 dark:text-slate-300 leading-relaxed">
                  Pure single-topic drill (React, Python, Docker, SQL, System Design). Questions test this one skill only.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* ─── MODE A: TARGET JOB ROLE ────────────────────────────────────── */}
        {practiceMode === 'role' && (
          <>
            {/* Step 1: Target Role */}
            <div className="card space-y-4">
              <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-base">
                <Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>1. Target Job Role</span>
              </div>
              <p className="text-xs text-charcoal-500 dark:text-slate-300">
                Enter the exact position you are targeting. Questions will be tailored to industry expectations for this title.
              </p>
              <input
                type="text"
                className="input"
                placeholder="e.g. Senior Backend Engineer, Data Scientist, Frontend React Developer"
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                required
              />
            </div>

            {/* Step 2: Attach Resume */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-base">
                  <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <span>2. Attach Analyzed Resume (Optional)</span>
                </div>
                {resumes.length === 0 && !loadingResumes && (
                  <span className="text-xs text-charcoal-400">No resumes uploaded yet</span>
                )}
              </div>
              <p className="text-xs text-charcoal-500 dark:text-slate-300">
                Attaching your resume allows Gemini to inquire about your real projects, technologies, and specific experience.
              </p>

              {loadingResumes ? (
                <div className="flex items-center gap-2 text-sm text-charcoal-400 py-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading your resumes...
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedResumeId(undefined)}
                    className={`p-3.5 rounded border text-left cursor-pointer transition-all ${
                      selectedResumeId === undefined
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                        : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600 text-charcoal-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-medium text-sm">
                      <span className="font-semibold text-charcoal-800 dark:text-white">No Resume (Generic)</span>
                      {selectedResumeId === undefined && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    </div>
                    <p className="text-xs text-charcoal-500 dark:text-slate-300 mt-1">General questions for the role only</p>
                  </div>

                  {resumes.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedResumeId(r.id)}
                      className={`p-3.5 rounded border text-left cursor-pointer transition-all ${
                        selectedResumeId === r.id
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                          : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600 text-charcoal-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between font-medium text-sm">
                        <span className="truncate max-w-[200px] font-semibold text-charcoal-800 dark:text-white">{r.original_filename}</span>
                        {selectedResumeId === r.id && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                      </div>
                      <p className="text-xs text-charcoal-500 dark:text-slate-300 mt-1">
                        {r.has_analysis ? 'AI Analyzed' : 'Raw Text'}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 3: Interview Category */}
            <div className="card space-y-4">
              <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-base">
                <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>3. Interview Category</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CATEGORIES.map((cat) => (
                  <div
                    key={cat.id}
                    onClick={() => setCategory(cat.id)}
                    className={`p-4 rounded border text-left cursor-pointer transition-all ${
                      category === cat.id
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                        : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600 text-charcoal-700 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-medium text-sm">
                      <span className="font-semibold text-charcoal-800 dark:text-white">{cat.title}</span>
                      {category === cat.id && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                    </div>
                    <p className="text-xs text-charcoal-500 dark:text-slate-300 mt-1 leading-relaxed">{cat.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ─── MODE B: SPECIFIC SKILL PRACTICE ───────────────────────────── */}
        {practiceMode === 'skill' && (
          <div className="card space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-base">
                <Target className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>1. Select or Type Skill to Master</span>
              </div>
              {targetSkill && (
                <button
                  type="button"
                  onClick={() => setTargetSkill('')}
                  className="text-xs text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer font-medium"
                >
                  <X className="w-3.5 h-3.5" /> Clear Skill
                </button>
              )}
            </div>

            <p className="text-xs text-charcoal-500 dark:text-slate-300">
              Pick any language, framework, or concept below (or type a custom one). The entire mock interview will be dedicated 100% to this skill.
            </p>

            {/* Active Selected Skill Banner */}
            {targetSkill.trim() ? (
              <div className="p-4 bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/40 rounded-xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm shrink-0">
                    <Zap className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Skill Selected:</span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-sm font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40">
                        {targetSkill.trim()}
                      </span>
                    </div>
                    <p className="text-xs text-charcoal-600 dark:text-slate-300 mt-1">
                      Gemini AI will test your hands-on code design, internal execution, edge cases, and production debugging in <strong>{targetSkill.trim()}</strong>.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTargetSkill('')}
                  className="p-1.5 rounded-full hover:bg-emerald-500/20 text-charcoal-400 dark:text-slate-400 hover:text-charcoal-700 dark:hover:text-white transition-colors cursor-pointer shrink-0"
                  title="Remove skill"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="p-3 bg-charcoal-50 dark:bg-charcoal-900/50 border border-dashed border-charcoal-300 dark:border-charcoal-700 rounded-lg text-xs text-charcoal-500 dark:text-slate-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Please select a skill from below or type a custom technology to begin.</span>
              </div>
            )}

            {/* Custom Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-charcoal-700 dark:text-slate-200 block">
                Type Any Technology or Topic
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="input text-xs"
                  placeholder="e.g. React, Python, Docker, PostgreSQL, System Design, Kubernetes, Kafka, Rust..."
                  value={targetSkill}
                  onChange={(e) => setTargetSkill(e.target.value)}
                />
                {targetSkill && (
                  <button
                    type="button"
                    onClick={() => setTargetSkill('')}
                    className="btn-secondary text-xs px-3"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Skill Pills */}
            <div className="space-y-3.5 pt-2 border-t border-charcoal-100 dark:border-charcoal-700">
              {/* Profile Skills */}
              {userProfileSkills.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-charcoal-600 dark:text-slate-300 block uppercase tracking-wider">
                    From Your Profile:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {userProfileSkills.map((s) => {
                      const isSelected = targetSkill.toLowerCase().trim() === s.toLowerCase().trim();
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setTargetSkill(isSelected ? '' : s)}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                              : 'bg-white dark:bg-charcoal-800 text-charcoal-700 dark:text-slate-200 border border-charcoal-200 dark:border-charcoal-700 hover:border-emerald-500/60'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}{s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Resume Skills */}
              {resumeSkills.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-charcoal-600 dark:text-slate-300 block uppercase tracking-wider">
                    From Your Resume:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {resumeSkills.slice(0, 15).map((s) => {
                      const isSelected = targetSkill.toLowerCase().trim() === s.toLowerCase().trim();
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setTargetSkill(isSelected ? '' : s)}
                          className={`text-xs px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                              : 'bg-white dark:bg-charcoal-800 text-charcoal-700 dark:text-slate-200 border border-charcoal-200 dark:border-charcoal-700 hover:border-emerald-500/60'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}{s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Popular Tech Skills */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-charcoal-600 dark:text-slate-300 block uppercase tracking-wider">
                  Popular Skills to Practice:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_SKILLS.map((s) => {
                    const isSelected = targetSkill.toLowerCase().trim() === s.toLowerCase().trim();
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setTargetSkill(isSelected ? '' : s)}
                        className={`text-xs px-3 py-1.5 rounded-lg transition-all font-medium cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                            : 'bg-white dark:bg-charcoal-800 text-charcoal-700 dark:text-slate-200 border border-charcoal-200 dark:border-charcoal-700 hover:border-emerald-500/60'
                        }`}
                      >
                        {isSelected ? '✓ ' : '+ '}{s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Skill Practice Format & Code Compiler Option */}
            <div className="pt-4 border-t border-charcoal-100 dark:border-charcoal-700 space-y-3">
              <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-sm">
                <Terminal className="w-4 h-4 text-emerald-500" />
                <span>Skill Practice Focus & Compiler</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSkillFocusType('mixed')}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                    skillFocusType === 'mixed'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                      : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 text-charcoal-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-semibold text-charcoal-800 dark:text-white">Mixed: Concepts & Code</span>
                  </div>
                  <p className="text-[11px] text-charcoal-500 dark:text-slate-300 mt-1">
                    Balanced combination of conceptual architecture questions and interactive coding challenges.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSkillFocusType('coding')}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                    skillFocusType === 'coding'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                      : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 text-charcoal-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-xs">
                    <Code2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-semibold text-charcoal-800 dark:text-white">Coding & Compiler</span>
                  </div>
                  <p className="text-[11px] text-charcoal-500 dark:text-slate-300 mt-1">
                    Hands-on programming challenges. Write and execute code directly in the integrated live compiler.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSkillFocusType('conceptual')}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                    skillFocusType === 'conceptual'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                      : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 text-charcoal-700 dark:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-medium text-xs">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-semibold text-charcoal-800 dark:text-white">Conceptual & Design</span>
                  </div>
                  <p className="text-[11px] text-charcoal-500 dark:text-slate-300 mt-1">
                    Internals, execution lifecycle, scaling trade-offs, concurrency models, and architecture design.
                  </p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── SHARED STEPS: DIFFICULTY & LENGTH ─────────────────────────── */}
        {/* Difficulty Level */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 text-charcoal-800 dark:text-white font-semibold text-base">
            <BarChart className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>{practiceMode === 'role' ? '4.' : '2.'} Difficulty Level</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DIFFICULTIES.map((diff) => (
              <div
                key={diff.id}
                onClick={() => setDifficulty(diff.id)}
                className={`p-4 rounded border text-left cursor-pointer transition-all ${
                  difficulty === diff.id
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500 shadow-sm'
                    : 'border-charcoal-200 dark:border-charcoal-700 bg-white dark:bg-charcoal-850 hover:border-charcoal-300 dark:hover:border-charcoal-600 text-charcoal-700 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between font-medium text-sm">
                  <span className="font-semibold text-charcoal-800 dark:text-white">{diff.label}</span>
                  {difficulty === diff.id && <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                </div>
                <p className="text-xs text-charcoal-500 dark:text-slate-300 mt-1">{diff.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Session Length & Questions */}
        <div className="card grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="label flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{practiceMode === 'role' ? '5.' : '3.'} Number of Questions</span>
            </label>
            <select
              className="input"
              value={totalQuestions}
              onChange={(e) => setTotalQuestions(Number(e.target.value))}
            >
              <option value={3}>3 Questions (Quick Sprint)</option>
              <option value={5}>5 Questions (Standard Practice)</option>
              <option value={8}>8 Questions (Deep Dive)</option>
              <option value={10}>10 Questions (Full Simulation)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="label flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Target Duration
            </label>
            <select
              className="input"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
            >
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={45}>45 Minutes</option>
              <option value={60}>60 Minutes</option>
            </select>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={creating}
            className="btn-primary text-base px-8 py-3 w-full sm:w-auto"
          >
            {creating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Generating Questions with Gemini AI...
              </>
            ) : practiceMode === 'skill' ? (
              <>
                <Zap className="w-5 h-5" />
                Launch {targetSkill.trim() ? `"${targetSkill.trim()}"` : 'Skill'} Practice Interview
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Launch {jobRole.trim() ? `"${jobRole.trim()}"` : ''} Job Interview
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
