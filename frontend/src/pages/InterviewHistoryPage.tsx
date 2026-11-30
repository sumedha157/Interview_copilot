import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { interviewService } from '../services/interview.service';
import type { InterviewSession } from '../types';
import { getErrorMessage, getScoreBg, getDifficultyColor, formatDateTime } from '../utils';
import toast from 'react-hot-toast';
import {
  Clock,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  Plus,
  Loader2,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react';

export function InterviewHistoryPage() {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const data = await interviewService.getInterviews();
      setSessions(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch = s.job_role.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Interview History</h1>
          <p className="text-sm text-charcoal-500 mt-0.5">
            Review past mock interviews, inspect question-by-question evaluations, and trace your growth.
          </p>
        </div>
        <Link to="/interview/config" className="btn-primary">
          <Plus className="w-4 h-4" />
          New Interview
        </Link>
      </div>

      {/* Filter and Search controls */}
      <div className="card p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search by job role or position..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="w-full sm:w-auto flex items-center gap-2">
          <Filter className="w-4 h-4 text-charcoal-400 flex-shrink-0" />
          <select
            className="input w-full sm:w-48 text-xs"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Technical">Technical</option>
            <option value="HR">HR & Culture</option>
            <option value="Behavioral">Behavioral (STAR)</option>
            <option value="Project-Based">Project-Based</option>
            <option value="Coding">Coding & Problem-Solving</option>
            <option value="Mixed">Mixed</option>
          </select>
        </div>
      </div>

      {/* Sessions List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 text-sage-600 animate-spin" />
          <p className="text-sm text-charcoal-500">Loading interview records from local SQLite database...</p>
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="card text-center py-16 space-y-3">
          <Clock className="w-10 h-10 text-charcoal-300 mx-auto" />
          <p className="text-sm text-charcoal-600 font-medium">No interview sessions found.</p>
          <p className="text-xs text-charcoal-400">
            {search || categoryFilter !== 'All' ? 'Try adjusting your search filters.' : 'Launch your first mock interview now.'}
          </p>
          <Link to="/interview/config" className="btn-primary inline-flex mt-2">
            Configure Interview
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSessions.map((session) => (
            <div
              key={session.id}
              className="card p-4 hover:border-sage-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start sm:items-center gap-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-base flex-shrink-0 ${
                  session.overall_score != null ? getScoreBg(session.overall_score) : 'bg-charcoal-100 text-charcoal-500'
                }`}>
                  {session.overall_score != null ? session.overall_score.toFixed(1) : '—'}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-charcoal-800 dark:text-white text-sm">
                      {session.target_skill ? `${session.target_skill} Practice` : session.job_role}
                    </span>
                    <span className={`badge ${getDifficultyColor(session.difficulty)}`}>{session.difficulty}</span>
                    {session.target_skill ? (
                      <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border dark:border-emerald-500/40 font-semibold flex items-center gap-1">
                        <span>🎯 Skill Practice</span>
                      </span>
                    ) : (
                      <span className="badge badge-sage">{session.category}</span>
                    )}
                    {session.status === 'in_progress' && (
                      <span className="badge badge-amber">In Progress</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-charcoal-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {session.completed_at ? formatDateTime(session.completed_at) : formatDateTime(session.started_at)}
                    </span>
                    <span>•</span>
                    <span>{session.answered_count ?? session.total_questions} Questions</span>
                  </div>

                  {session.performance_summary && (
                    <p className="text-xs text-charcoal-500 line-clamp-1 max-w-xl">
                      {session.performance_summary}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center">
                <Link
                  to={session.status === 'completed' ? `/interview/results/${session.id}` : `/interview/room/${session.id}`}
                  className="btn-secondary text-xs px-3.5 py-1.5 flex items-center gap-1"
                >
                  <span>{session.status === 'completed' ? 'View Report' : 'Resume'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
