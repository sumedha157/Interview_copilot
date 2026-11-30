import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { analyticsService } from '../services/analytics.service';
import type { DashboardStats } from '../types';
import { formatDateTime, getScoreBg, getDifficultyColor } from '../utils';
import { Plus, TrendingUp, Award, Clock, MessageSquare, ArrowRight, FileText } from 'lucide-react';

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsService.getDashboard()
      .then(setStats)
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const statCards = stats ? [
    { label: 'Total Interviews', value: stats.total_interviews, icon: MessageSquare, color: 'text-sage-600' },
    { label: 'Average Score', value: stats.avg_score > 0 ? `${stats.avg_score}/10` : '—', icon: TrendingUp, color: 'text-sky-600' },
    { label: 'Best Score', value: stats.highest_score > 0 ? `${stats.highest_score}/10` : '—', icon: Award, color: 'text-amber-600' },
    { label: 'This Week', value: stats.interviews_this_week, icon: Clock, color: 'text-charcoal-600' },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Welcome back, {user?.full_name?.split(' ')[0]}</h1>
          <p className="text-sm text-charcoal-500 mt-0.5">
            {user?.target_role ? `Preparing for: ${user.target_role}` : 'Ready to practice?'}
          </p>
        </div>
        <Link to="/interview/config" className="btn-primary">
          <Plus className="w-4 h-4" />
          New Interview
        </Link>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse h-24 bg-charcoal-100 dark:bg-charcoal-700/50" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-4">
          {statCards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <div className="flex items-start justify-between mb-3">
                <span className="text-xs font-medium text-charcoal-500 dark:text-charcoal-400 uppercase tracking-wide">{label}</span>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <p className="text-2xl font-semibold text-charcoal-800 dark:text-white">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-4">
        <Link to="/resume" className="card flex items-center gap-4 hover:border-sage-300 dark:hover:border-sage-500 transition-colors group">
          <div className="w-10 h-10 bg-sage-100 dark:bg-sage-950/70 rounded flex items-center justify-center group-hover:bg-sage-200 dark:group-hover:bg-sage-900 transition-colors flex-shrink-0">
            <FileText className="w-5 h-5 text-sage-600 dark:text-sage-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-200">Upload Resume</p>
            <p className="text-xs text-charcoal-400 dark:text-charcoal-400">Get AI-powered analysis</p>
          </div>
          <ArrowRight className="w-4 h-4 text-charcoal-300 dark:text-charcoal-500 group-hover:text-sage-500 transition-colors" />
        </Link>

        <Link to="/interview/config" className="card flex items-center gap-4 hover:border-sage-300 dark:hover:border-sage-500 transition-colors group">
          <div className="w-10 h-10 bg-sky-100 dark:bg-sky-950/70 rounded flex items-center justify-center group-hover:bg-sky-200 dark:group-hover:bg-sky-900 transition-colors flex-shrink-0">
            <MessageSquare className="w-5 h-5 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-200">Mock Interview</p>
            <p className="text-xs text-charcoal-400 dark:text-charcoal-400">Practice with AI interviewer</p>
          </div>
          <ArrowRight className="w-4 h-4 text-charcoal-300 dark:text-charcoal-500 group-hover:text-sky-500 transition-colors" />
        </Link>

        <Link to="/analytics" className="card flex items-center gap-4 hover:border-sage-300 dark:hover:border-sage-500 transition-colors group">
          <div className="w-10 h-10 bg-amber-100 dark:bg-amber-950/70 rounded flex items-center justify-center group-hover:bg-amber-200 dark:group-hover:bg-amber-900 transition-colors flex-shrink-0">
            <TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-200">View Analytics</p>
            <p className="text-xs text-charcoal-400 dark:text-charcoal-400">Track your progress</p>
          </div>
          <ArrowRight className="w-4 h-4 text-charcoal-300 dark:text-charcoal-500 group-hover:text-amber-500 transition-colors" />
        </Link>
      </div>

      {/* Recent interviews */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="section-title mb-0">Recent Interviews</h2>
          <Link to="/history" className="text-xs text-sage-600 hover:text-sage-700 font-medium">
            View all →
          </Link>
        </div>

        {!stats || stats.recent_sessions.length === 0 ? (
          <div className="text-center py-10">
            <MessageSquare className="w-10 h-10 text-charcoal-200 dark:text-charcoal-600 mx-auto mb-3" />
            <p className="text-sm text-charcoal-500 dark:text-charcoal-400 mb-4">No interviews yet. Start your first practice session.</p>
            <Link to="/interview/config" className="btn-primary">
              <Plus className="w-4 h-4" />
              Start Interview
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {stats.recent_sessions.map((session) => (
              <Link
                key={session.id}
                to={`/interview/results/${session.id}`}
                className="flex items-center justify-between p-3 rounded hover:bg-ivory-200 dark:hover:bg-charcoal-700/60 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="text-xs text-charcoal-400 dark:text-charcoal-500 w-20 flex-shrink-0">
                    {session.completed_at ? formatDateTime(session.completed_at).split(',')[0] : '—'}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-charcoal-700 dark:text-charcoal-200">{session.job_role}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-charcoal-400 dark:text-charcoal-400">{session.category}</span>
                      <span className={`badge ${getDifficultyColor(session.difficulty)}`}>{session.difficulty}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {session.overall_score != null && (
                    <span className={`text-sm font-semibold px-2.5 py-1 rounded ${getScoreBg(session.overall_score)}`}>
                      {session.overall_score.toFixed(1)}/10
                    </span>
                  )}
                  <ArrowRight className="w-3.5 h-3.5 text-charcoal-300 dark:text-charcoal-500 group-hover:text-charcoal-500 dark:group-hover:text-charcoal-300 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
