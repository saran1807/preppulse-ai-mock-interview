import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Download,
  Printer,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { interviewAPI } from '../api/client';
import ScoreRing from '../components/ScoreRing';
import {
  downloadSessionMarkdown,
  formatDate,
  getScoreColor,
  getVerdictBadge,
} from '../utils/formatters';

export default function ReportPage() {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openIds, setOpenIds] = useState({});

  useEffect(() => {
    interviewAPI
      .get(id)
      .then((res) => {
        setSession(res.data);
        if (res.data.answers?.[0]) {
          setOpenIds({ [res.data.answers[0].id]: true });
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="card p-8 text-center">
        <p className="text-slate-600 mb-4">Report not found.</p>
        <Link to="/dashboard" className="btn-primary">Back to Dashboard</Link>
      </div>
    );
  }

  const radarData = [
    { metric: 'Technical', score: session.technical_score || 0 },
    { metric: 'Clarity', score: session.clarity_score || 0 },
    { metric: 'Depth', score: session.depth_score || 0 },
    { metric: 'Relevance', score: session.relevance_score || 0 },
  ];

  const toggle = (ansId) => setOpenIds((prev) => ({ ...prev, [ansId]: !prev[ansId] }));

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <Link to="/history" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
          <ArrowLeft className="w-4 h-4" />
          Back to History
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={() => downloadSessionMarkdown(session)} className="btn-secondary py-2 px-3.5 text-xs">
            <Download className="w-4 h-4" /> Export Markdown
          </button>
          <button onClick={() => window.print()} className="btn-secondary py-2 px-3.5 text-xs">
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
          <Link to="/new" className="btn-primary py-2 px-4 text-xs">
            <PlusCircle className="w-4 h-4" /> New Mock
          </Link>
        </div>
      </div>

      {/* Summary Hero */}
      <div className="card p-6 sm:p-8">
        <div className="grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getVerdictBadge(session.readiness_verdict)}`}>
                {session.readiness_verdict || 'Completed'}
              </span>
              <span className="text-xs text-slate-500">
                {session.role} · {session.difficulty} · {formatDate(session.completed_at || session.started_at)}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{session.title}</h1>
            <p className="text-sm text-slate-600 leading-relaxed">{session.summary_feedback}</p>
            <div className="text-xs text-slate-400">
              Evaluated by: <span className="font-semibold text-slate-600">{session.ai_provider_used}</span>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <ScoreRing score={session.overall_score || 0} size={120} strokeWidth={11} label="Overall" />
            <p className="text-xs font-semibold text-slate-600 mt-3">
              {session.answers?.filter((a) => !a.is_skipped).length || 0}/{session.answers?.length || 0} Questions Answered
            </p>
          </div>
        </div>
      </div>

      {/* Radar + Strengths / Weaknesses */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-base font-bold text-slate-900 mb-3">Competency Radar</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#334155' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#4f46e5"
                  fill="#6366f1"
                  fillOpacity={0.32}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-emerald-700 flex items-center gap-2 mb-2.5">
              <CheckCircle2 className="w-4 h-4" /> Key Strengths
            </h3>
            <ul className="space-y-2 text-xs text-slate-700">
              {(session.top_strengths || []).map((s, i) => (
                <li key={i} className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  {s}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold text-amber-700 flex items-center gap-2 mb-2.5">
              <AlertCircle className="w-4 h-4" /> Areas to Sharpen
            </h3>
            <ul className="space-y-2 text-xs text-slate-700">
              {(session.improvement_areas || []).map((a, i) => (
                <li key={i} className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Question-by-question breakdown */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Question-by-Question Review</h2>
        {(session.answers || []).map((a) => {
          const isOpen = Boolean(openIds[a.id]);
          return (
            <div key={a.id} className="card overflow-hidden">
              <button
                type="button"
                onClick={() => toggle(a.id)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-brand-700">Q{a.question_order}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {a.category}
                    </span>
                    <span className="text-xs text-slate-500">{a.topic}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 line-clamp-2">{a.question_text}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`text-lg font-extrabold ${getScoreColor(a.score)}`}>
                    {Math.round(a.score || 0)}
                  </span>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 space-y-4 text-sm">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1">Your Answer</h4>
                    <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                      {a.is_skipped ? 'Question was skipped.' : a.user_answer || 'No response recorded.'}
                    </p>
                  </div>

                  {a.code_snippet && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1">Code / Notes</h4>
                      <pre className="p-3.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto">
                        {a.code_snippet}
                      </pre>
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-1">AI Feedback</h4>
                    <p className="text-slate-700">{a.ai_feedback}</p>
                  </div>

                  {a.matched_keywords?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 items-center">
                      <span className="text-xs font-semibold text-slate-500 mr-1">Matched Keywords:</span>
                      {a.matched_keywords.map((kw) => (
                        <span key={kw} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

                  {a.sample_answer && (
                    <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100">
                      <h4 className="text-xs font-bold uppercase tracking-wide text-indigo-700 mb-1">
                        Model Answer
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{a.sample_answer}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
