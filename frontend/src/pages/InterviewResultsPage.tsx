import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { interviewService } from '../services/interview.service';
import type { InterviewSession } from '../types';
import { getErrorMessage, getScoreBg, getDifficultyColor, formatDateTime } from '../utils';
import toast from 'react-hot-toast';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
  BookOpen,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  Loader2,
  FileText,
  Target,
} from 'lucide-react';

export function InterviewResultsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const sessionId = Number(id);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!sessionId) return;

    interviewService.getInterview(sessionId)
      .then((data) => {
        setSession(data);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  const toggleQuestion = (qId: number) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [qId]: !prev[qId],
    }));
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-sage-600 animate-spin" />
        <p className="text-sm text-charcoal-600">Compiling interview results & AI feedback...</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="card text-center py-16">
        <p className="text-charcoal-500 mb-4">Interview session not found.</p>
        <Link to="/history" className="btn-secondary">View Interview History</Link>
      </div>
    );
  }

  const feedback = session.feedback;
  const overallScore = session.overall_score ?? 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Header Banner */}
      <div className="card bg-gradient-to-br from-white via-white to-sage-50 dark:from-charcoal-850 dark:via-charcoal-850 dark:to-charcoal-900 border-sage-300 dark:border-charcoal-700 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className={`badge ${getDifficultyColor(session.difficulty)}`}>
                {session.difficulty}
              </span>
              {session.target_skill ? (
                <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-500/40 font-semibold flex items-center gap-1">
                  <span>🎯</span>
                  <span>Skill Practice: {session.target_skill}</span>
                </span>
              ) : (
                <span className="badge badge-sage">{session.category}</span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-charcoal-800 dark:text-white">
              {session.target_skill ? `${session.target_skill} Practice Results` : `${session.job_role} Interview Results`}
            </h1>
            <div className="flex items-center gap-3 text-xs text-charcoal-400">
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{session.completed_at ? formatDateTime(session.completed_at) : 'Completed'}</span>
              </div>
              <span>•</span>
              <span>{session.answered_count || session.questions?.length || 0} Questions Evaluated</span>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center bg-white dark:bg-charcoal-850 p-4 rounded-lg border border-charcoal-200 dark:border-charcoal-700 shadow-sm min-w-[140px]">
            <span className="text-xs font-semibold text-charcoal-500 dark:text-charcoal-400 uppercase tracking-wider mb-1">
              Overall Score
            </span>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-black ${getScoreBg(overallScore)}`}>
              {overallScore.toFixed(1)}
            </div>
            <span className="text-[11px] text-charcoal-400 mt-1">out of 10.0</span>
          </div>
        </div>

        {/* Quick action buttons */}
        <div className="flex flex-wrap items-center gap-3 mt-6 pt-6 border-t border-charcoal-100">
          <Link to="/interview/config" className="btn-primary text-xs">
            <RotateCcw className="w-3.5 h-3.5" />
            Practice Another Interview
          </Link>
          <Link to="/analytics" className="btn-secondary text-xs">
            <Award className="w-3.5 h-3.5 text-sage-600" />
            View Analytics & Trends
          </Link>
        </div>
      </div>

      {/* AI Performance Summary */}
      {feedback?.overall_summary && (
        <div className="card space-y-3">
          <div className="flex items-center gap-2 font-semibold text-charcoal-800 text-sm">
            <FileText className="w-4 h-4 text-sage-600" />
            <span>AI Executive Summary</span>
          </div>
          <p className="text-sm text-charcoal-600 leading-relaxed">
            {feedback.overall_summary}
          </p>
        </div>
      )}

      {/* Strengths & Improvement Areas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {feedback?.top_strengths && feedback.top_strengths.length > 0 && (
          <div className="card bg-sage-50/50 dark:bg-emerald-950/25 border-sage-200 dark:border-emerald-500/30 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-sage-900 dark:text-emerald-400 text-sm">
              <CheckCircle2 className="w-4 h-4 text-sage-600 dark:text-emerald-400" />
              <span>Key Strengths Identified</span>
            </div>
            <ul className="space-y-2 text-xs text-charcoal-700 dark:text-slate-100">
              {feedback.top_strengths.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-sage-600 dark:text-emerald-400 font-bold">✓</span>
                  <span className="leading-relaxed">{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {feedback?.improvement_areas && feedback.improvement_areas.length > 0 && (
          <div className="card bg-amber-50/50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-500/30 space-y-3">
            <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-400 text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Critical Areas to Strengthen</span>
            </div>
            <ul className="space-y-2 text-xs text-charcoal-700 dark:text-slate-100">
              {feedback.improvement_areas.map((imp, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-600 dark:text-amber-400 font-bold">→</span>
                  <span className="leading-relaxed">{imp}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Actionable Preparation Plan */}
      {feedback?.preparation_plan && feedback.preparation_plan.length > 0 && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2 font-semibold text-charcoal-800 text-sm">
            <Target className="w-4 h-4 text-sage-600" />
            <span>Personalized Action & Study Plan</span>
          </div>
          <div className="divide-y divide-charcoal-100">
            {feedback.preparation_plan.map((item, idx) => (
              <div key={idx} className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-charcoal-800">{item.topic}</span>
                    <span className={`badge ${
                      item.priority === 'High' ? 'badge-rose' : item.priority === 'Medium' ? 'badge-amber' : 'badge-sage'
                    }`}>
                      {item.priority} Priority
                    </span>
                  </div>
                  <p className="text-xs text-charcoal-500">{item.resources}</p>
                </div>
                {item.timeline && (
                  <span className="text-xs text-charcoal-400 font-mono whitespace-nowrap">
                    {item.timeline}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Detailed Q&A Breakdown */}
      <div className="space-y-3 pt-2">
        <h2 className="section-title">Question by Question Review</h2>

        <div className="space-y-3">
          {session.questions?.map((q, idx) => {
            const isExpanded = expandedQuestions[q.id] ?? false;
            const evalData = q.evaluation;
            const score = evalData?.overall_score ?? 0;

            return (
              <div key={q.id} className="card p-0 overflow-hidden border-charcoal-200 dark:border-charcoal-700">
                <div
                  onClick={() => toggleQuestion(q.id)}
                  className="p-4 bg-white dark:bg-charcoal-800 hover:bg-ivory-50 dark:hover:bg-charcoal-700/50 flex items-center justify-between gap-4 cursor-pointer transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-charcoal-100 dark:bg-charcoal-700 text-charcoal-600 dark:text-charcoal-300 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-charcoal-800 dark:text-white line-clamp-2">
                        {q.question_text}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-charcoal-400 dark:text-charcoal-400 capitalize">{q.question_type || 'Technical'}</span>
                        {q.is_follow_up && <span className="badge badge-amber text-[10px]">Follow-Up</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded ${getScoreBg(score)}`}>
                      {score.toFixed(1)}/10
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-charcoal-400" /> : <ChevronDown className="w-4 h-4 text-charcoal-400" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-5 border-t border-charcoal-200 dark:border-charcoal-700 bg-ivory-50/40 dark:bg-charcoal-900/60 space-y-4 text-xs">
                    {/* User's Answer */}
                    <div>
                      <span className="font-semibold text-charcoal-700 dark:text-charcoal-200 block mb-1">Your Submitted Answer:</span>
                      <p className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700 text-charcoal-700 dark:text-charcoal-200 whitespace-pre-wrap leading-relaxed">
                        {q.answer?.answer_text || 'No answer recorded.'}
                      </p>
                    </div>

                    {/* Criteria Breakdown */}
                    {evalData && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        <div className="bg-white dark:bg-charcoal-850 p-2 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                          <span className="text-[10px] text-charcoal-400 uppercase block">Technical</span>
                          <span className="font-bold text-charcoal-700 dark:text-charcoal-100">{evalData.technical_score.toFixed(1)}</span>
                        </div>
                        <div className="bg-white dark:bg-charcoal-850 p-2 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                          <span className="text-[10px] text-charcoal-400 uppercase block">Relevance</span>
                          <span className="font-bold text-charcoal-700 dark:text-charcoal-100">{evalData.relevance_score.toFixed(1)}</span>
                        </div>
                        <div className="bg-white dark:bg-charcoal-850 p-2 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                          <span className="text-[10px] text-charcoal-400 uppercase block">Clarity</span>
                          <span className="font-bold text-charcoal-700 dark:text-charcoal-100">{evalData.clarity_score.toFixed(1)}</span>
                        </div>
                        <div className="bg-white dark:bg-charcoal-850 p-2 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                          <span className="text-[10px] text-charcoal-400 uppercase block">Depth</span>
                          <span className="font-bold text-charcoal-700 dark:text-charcoal-100">{evalData.depth_score.toFixed(1)}</span>
                        </div>
                        <div className="bg-white dark:bg-charcoal-850 p-2 rounded border border-charcoal-200 dark:border-charcoal-700 text-center">
                          <span className="text-[10px] text-charcoal-400 uppercase block">Comm.</span>
                          <span className="font-bold text-charcoal-700 dark:text-charcoal-100">{evalData.communication_score.toFixed(1)}</span>
                        </div>
                      </div>
                    )}

                    {/* Strengths & Weaknesses */}
                    {evalData && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {evalData.strengths && evalData.strengths.length > 0 && (
                          <div className="bg-white dark:bg-charcoal-850 p-3 rounded border border-sage-200 dark:border-emerald-900/50">
                            <span className="font-semibold text-sage-800 dark:text-emerald-400 block mb-1">Strengths:</span>
                            <ul className="space-y-1 text-charcoal-600 dark:text-charcoal-300">
                              {evalData.strengths.map((s, i) => (
                                <li key={i}>• {s}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {evalData.improvements && evalData.improvements.length > 0 && (
                          <div className="bg-white dark:bg-charcoal-850 p-3 rounded border border-amber-200 dark:border-amber-900/50">
                            <span className="font-semibold text-amber-800 dark:text-amber-400 block mb-1">Improvements:</span>
                            <ul className="space-y-1 text-charcoal-600 dark:text-charcoal-300">
                              {evalData.improvements.map((imp, i) => (
                                <li key={i}>• {imp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Ideal Sample Answer */}
                    {evalData?.ideal_answer && (
                      <div>
                        <span className="font-semibold text-charcoal-700 dark:text-charcoal-200 block mb-1">Ideal Model Answer:</span>
                        <div className="p-3 bg-white dark:bg-charcoal-850 rounded border border-charcoal-200 dark:border-charcoal-700 text-charcoal-700 dark:text-charcoal-200 leading-relaxed">
                          {evalData.ideal_answer}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
