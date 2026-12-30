import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, ArrowRight, PlusCircle, Loader2 } from 'lucide-react';
import { interviewAPI } from '../api/client';
import { formatDate, getScoreColor, getVerdictBadge } from '../utils/formatters';

export default function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    interviewAPI
      .list({ status: statusFilter })
      .then((res) => setSessions(res.data))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interview session permanently?')) return;
    await interviewAPI.remove(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Interview History
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review past reports, resume unfinished sessions, or delete old practice runs.
          </p>
        </div>
        <Link to="/new" className="btn-primary">
          <PlusCircle className="w-4 h-4" /> New Interview
        </Link>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'all', label: 'All Sessions' },
          { key: 'completed', label: 'Completed' },
          { key: 'in_progress', label: 'In Progress' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
              statusFilter === tab.key
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-56">
            <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No sessions found for this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Session</th>
                  <th className="px-4 py-3.5">Role &amp; Type</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Score</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-4 font-semibold text-slate-900">{s.title}</td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <div>{s.role}</div>
                      <div className="text-slate-400">{s.interview_type} · {s.difficulty}</div>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(s.started_at)}
                    </td>
                    <td className="px-4 py-4">
                      {s.status === 'completed' ? (
                        <span className={`font-extrabold ${getScoreColor(s.overall_score)}`}>
                          {s.overall_score}%
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {s.answered_count}/{s.question_count}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                          s.status === 'completed'
                            ? getVerdictBadge(s.readiness_verdict)
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {s.status === 'completed' ? s.readiness_verdict : 'In Progress'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={s.status === 'completed' ? `/report/${s.id}` : `/interview/${s.id}`}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          {s.status === 'completed' ? 'Report' : 'Resume'}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDelete(s.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete session"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
