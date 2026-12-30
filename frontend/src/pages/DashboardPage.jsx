import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Trophy,
  Target,
  Flame,
  MessageSquareText,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { analyticsAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDate, getScoreColor, getVerdictBadge } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI
      .dashboard()
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-80">
        <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
      </div>
    );
  }

  const dimChartData = Object.entries(data?.dimension_averages || {}).map(([name, value]) => ({
    name,
    score: value,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.full_name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Readiness status:{' '}
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border ${getVerdictBadge(data?.readiness_level)}`}>
              {data?.readiness_level || 'Getting Started'}
            </span>
          </p>
        </div>
        <Link to="/new" className="btn-primary px-5 py-2.5">
          <PlusCircle className="w-4 h-4" />
          Start Mock Interview
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Average Score',
            value: `${data?.average_score ?? 0}%`,
            sub: `Best: ${data?.best_score ?? 0}%`,
            icon: Target,
            color: 'bg-brand-50 text-brand-600',
          },
          {
            label: 'Completed Mocks',
            value: data?.completed_sessions ?? 0,
            sub: `${data?.in_progress_sessions ?? 0} in progress`,
            icon: Trophy,
            color: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Questions Answered',
            value: data?.total_questions_answered ?? 0,
            sub: 'Evaluated by AI',
            icon: MessageSquareText,
            color: 'bg-violet-50 text-violet-600',
          },
          {
            label: 'Practice Streak',
            value: `${data?.current_streak_days ?? 0}d`,
            sub: 'Keep momentum going',
            icon: Flame,
            color: 'bg-amber-50 text-amber-600',
          },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">{value}</p>
                <p className="text-xs text-slate-500 mt-1">{sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Readiness Score Trend</h2>
              <p className="text-xs text-slate-500">Progress across your completed mock interviews</p>
            </div>
          </div>
          {data?.score_trend?.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.score_trend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#scoreFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-sm">
              Complete your first mock interview to unlock score trends.
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-base font-bold text-slate-900">Scoring Dimensions</h2>
          <p className="text-xs text-slate-500 mb-4">Average rubric score (0–100)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dimChartData} layout="vertical" margin={{ top: 5, right: 16, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} width={76} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                  }}
                />
                <Bar dataKey="score" fill="#6366f1" radius={[0, 8, 8, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Strengths / Focus / Recent */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="card p-5 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              Top Strengths
            </h3>
            <ul className="space-y-2">
              {(data?.top_strengths?.length
                ? data.top_strengths
                : ['Complete an interview to discover your standout strengths.']
              ).map((s, idx) => (
                <li key={idx} className="text-xs text-slate-600 bg-emerald-50/60 border border-emerald-100 rounded-xl p-2.5">
                  {s}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Priority Focus Areas
            </h3>
            <ul className="space-y-2">
              {(data?.focus_areas?.length
                ? data.focus_areas
                : ['Actionable coaching tips will appear here after grading.']
              ).map((a, idx) => (
                <li key={idx} className="text-xs text-slate-600 bg-amber-50/60 border border-amber-100 rounded-xl p-2.5">
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Interview Sessions</h2>
            <Link to="/history" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {data?.recent_sessions?.length ? (
            <div className="divide-y divide-slate-100">
              {data.recent_sessions.map((s) => (
                <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{s.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.role} · {s.difficulty} · {formatDate(s.started_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {s.status === 'completed' ? (
                      <>
                        <span className={`text-sm font-extrabold ${getScoreColor(s.overall_score)}`}>
                          {s.overall_score}%
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getVerdictBadge(s.readiness_verdict)}`}>
                          {s.readiness_verdict}
                        </span>
                        <Link to={`/report/${s.id}`} className="btn-secondary py-1.5 px-3 text-xs">
                          Report
                        </Link>
                      </>
                    ) : (
                      <Link to={`/interview/${s.id}`} className="btn-primary py-1.5 px-3 text-xs">
                        Resume ({s.answered_count}/{s.question_count})
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-sm text-slate-500 mb-4">No mock interviews yet.</p>
              <Link to="/new" className="btn-primary">
                Launch Your First Interview
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
