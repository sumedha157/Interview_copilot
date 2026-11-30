import { useEffect, useState } from 'react';
import { analyticsService } from '../services/analytics.service';
import type { PerformanceData } from '../types';
import { getErrorMessage } from '../utils';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  AlertCircle,
  Lightbulb,
  Loader2,
  CheckCircle2,
  BarChart3,
  Target,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';

export function PerformanceAnalyticsPage() {
  const { isDark } = useTheme();
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  const gridStroke = isDark ? '#1e293b' : '#eeeeec';
  const tickFill = isDark ? '#94a3b8' : '#888882';

  useEffect(() => {
    analyticsService.getPerformance()
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        <p className="text-sm text-charcoal-600 dark:text-slate-300">Calculating your performance metrics...</p>
      </div>
    );
  }

  if (!data || (!data.trend_data.length && !data.category_scores.length)) {
    return (
      <div className="card text-center py-16 space-y-3">
        <BarChart3 className="w-12 h-12 text-charcoal-300 dark:text-charcoal-600 mx-auto" />
        <h2 className="text-base font-semibold text-charcoal-700 dark:text-white">No Analytics Available Yet</h2>
        <p className="text-xs text-charcoal-500 dark:text-slate-300 max-w-md mx-auto">
          Complete at least one mock interview to unlock your performance progress trend and tailored areas to improve.
        </p>
      </div>
    );
  }

  // Calculate quick stats from trend data
  const latestScore = data.trend_data.length > 0 ? data.trend_data[data.trend_data.length - 1].score : 0;
  const avgScore = data.trend_data.length > 0
    ? (data.trend_data.reduce((sum, item) => sum + item.score, 0) / data.trend_data.length).toFixed(1)
    : '0';

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Performance & Growth Insights</h1>
          <p className="text-sm text-charcoal-500 dark:text-slate-300 mt-1">
            Track your interview trajectory over time and focus directly on your priority areas to improve.
          </p>
        </div>

        {/* Quick summary badges */}
        <div className="flex items-center gap-3">
          <div className="bg-white dark:bg-charcoal-850 border border-charcoal-200 dark:border-charcoal-700 rounded-xl px-4 py-2 text-center shadow-sm">
            <span className="text-[11px] font-medium text-charcoal-500 dark:text-slate-400 uppercase tracking-wider block">Average Score</span>
            <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">{avgScore} / 10</span>
          </div>
          <div className="bg-white dark:bg-charcoal-850 border border-charcoal-200 dark:border-charcoal-700 rounded-xl px-4 py-2 text-center shadow-sm">
            <span className="text-[11px] font-medium text-charcoal-500 dark:text-slate-400 uppercase tracking-wider block">Latest Score</span>
            <span className="text-base font-bold text-charcoal-800 dark:text-white">{latestScore.toFixed(1)} / 10</span>
          </div>
        </div>
      </div>

      {/* The Single Relatable Graph: Interview Performance & Score Trajectory Over Time */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h2 className="section-title mb-0">Interview Score Trajectory</h2>
              <p className="text-xs text-charcoal-500 dark:text-slate-400">
                Your performance progression across recent mock interview sessions
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-medium text-charcoal-500 dark:text-slate-400 bg-charcoal-100 dark:bg-charcoal-800 px-2.5 py-1 rounded">
            Score Scale: 0 – 10
          </span>
        </div>

        <div className="h-72 w-full pt-2">
          {data.trend_data.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.trend_data} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: tickFill }} />
                <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tick={{ fontSize: 11, fill: tickFill }} />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)' }}
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0].payload;
                      return (
                        <div className="bg-white dark:bg-charcoal-850 p-3 rounded-lg shadow-xl border border-charcoal-200 dark:border-charcoal-700 text-xs">
                          <p className="font-semibold text-charcoal-800 dark:text-white text-sm">{item.job_role}</p>
                          <p className="text-charcoal-500 dark:text-slate-400 mt-0.5">{label} • {item.category}</p>
                          <div className="mt-2 pt-2 border-t border-charcoal-100 dark:border-charcoal-700/80 flex items-center justify-between gap-4">
                            <span className="text-charcoal-600 dark:text-slate-300">Score Achieved:</span>
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">{item.score} / 10</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="score"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                >
                  {data.trend_data.map((entry, index) => {
                    const isLatest = index === data.trend_data.length - 1;
                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          isLatest
                            ? (isDark ? '#34d399' : '#10b981')
                            : (isDark ? '#059669' : '#477044')
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-charcoal-400">
              Not enough interview sessions recorded yet to plot a trend.
            </div>
          )}
        </div>
      </div>

      {/* Prominently Highlighted: Areas to Improve & Actionable AI Guidance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Areas to Improve (Weaknesses to address) */}
        <div className="card space-y-4 bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-500/30">
          <div className="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-500/20 pb-3">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-base">
              <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertCircle className="w-4 h-4" />
              </div>
              <span>Key Areas to Improve</span>
            </div>
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/50 px-2 py-0.5 rounded-full border border-amber-300/40">
              Priority Focus
            </span>
          </div>

          <p className="text-xs text-charcoal-600 dark:text-slate-300 leading-relaxed">
            Specific technical concepts and answer depths where Gemini AI noticed gaps during your responses:
          </p>

          {data.weak_topics.length > 0 ? (
            <ul className="space-y-2.5">
              {data.weak_topics.map((w, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white/80 dark:bg-charcoal-900/60 border border-amber-200/50 dark:border-amber-500/20 text-xs text-charcoal-800 dark:text-slate-100"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span className="leading-relaxed font-medium">{w}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 rounded-lg bg-white/60 dark:bg-charcoal-900/40 text-center text-xs text-charcoal-500 dark:text-slate-400">
              No recurrent weaknesses identified! Continue taking interviews to spot new growth opportunities.
            </div>
          )}
        </div>

        {/* AI Action Plan & Recommended Next Steps */}
        <div className="card space-y-4 bg-sky-50/40 dark:bg-sky-950/20 border-sky-200 dark:border-sky-500/30">
          <div className="flex items-center justify-between border-b border-sky-200/60 dark:border-sky-500/20 pb-3">
            <div className="flex items-center gap-2 text-sky-800 dark:text-sky-300 font-semibold text-base">
              <div className="w-7 h-7 rounded-lg bg-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Lightbulb className="w-4 h-4" />
              </div>
              <span>Actionable Next Steps</span>
            </div>
            <span className="text-[11px] font-medium text-sky-700 dark:text-sky-400 bg-sky-100 dark:bg-sky-950/50 px-2 py-0.5 rounded-full border border-sky-300/40">
              AI Recommendations
            </span>
          </div>

          <p className="text-xs text-charcoal-600 dark:text-slate-300 leading-relaxed">
            Concrete study recommendations and strategy adjustments to raise your overall interview performance:
          </p>

          {data.recommendations.length > 0 ? (
            <ul className="space-y-2.5">
              {data.recommendations.map((r, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 p-2.5 rounded-lg bg-white/80 dark:bg-charcoal-900/60 border border-sky-200/50 dark:border-sky-500/20 text-xs text-charcoal-800 dark:text-slate-100"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
                  <span className="leading-relaxed font-medium">{r}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 rounded-lg bg-white/60 dark:bg-charcoal-900/40 text-center text-xs text-charcoal-500 dark:text-slate-400">
              Continue regular mock interview practice to receive tailored recommendations.
            </div>
          )}
        </div>
      </div>

      {/* Verified Strengths Banner */}
      {data.strong_topics.length > 0 && (
        <div className="card space-y-3 bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-500/30">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Proven Strengths You Excel At</span>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {data.strong_topics.map((t, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-white dark:bg-charcoal-850 border border-emerald-300/60 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200 shadow-sm"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
