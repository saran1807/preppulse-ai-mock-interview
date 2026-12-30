import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bookmark,
  Play,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { interviewAPI, questionAPI } from '../api/client';

export default function QuestionBankPage() {
  const navigate = useNavigate();
  const [questions, setQuestions] = useState([]);
  const [filters, setFilters] = useState({ roles: [], categories: [], difficulties: [] });
  const [role, setRole] = useState('All');
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState(null);

  useEffect(() => {
    questionAPI.filters().then((res) => setFilters(res.data));
  }, []);

  const loadQuestions = useCallback(() => {
    setLoading(true);
    questionAPI
      .list({
        role,
        category,
        difficulty,
        search,
        bookmarked_only: bookmarkedOnly,
      })
      .then((res) => setQuestions(res.data))
      .finally(() => setLoading(false));
  }, [role, category, difficulty, search, bookmarkedOnly]);

  useEffect(() => {
    const timer = setTimeout(loadQuestions, 180);
    return () => clearTimeout(timer);
  }, [loadQuestions]);

  const handleBookmark = async (id) => {
    const { data } = await questionAPI.toggleBookmark(id);
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, is_bookmarked: data.is_bookmarked } : q))
    );
  };

  const handlePracticeOne = async (q) => {
    setStartingId(q.id);
    try {
      const { data } = await interviewAPI.create({
        title: `Quick Practice: ${q.topic}`,
        role: q.role,
        difficulty: q.difficulty,
        interview_type: q.category,
        question_count: 1,
        time_per_question_sec: 180,
        specific_question_id: q.id,
      });
      navigate(`/interview/${data.id}`);
    } finally {
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Curated Question Bank
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Study high-signal questions stored in SQL, bookmark favorites, or launch a 1-question AI practice drill.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, SQL, React, FastAPI..."
            className="input-field pl-9"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
          <option value="All">All Roles</option>
          {filters.roles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-field">
          <option value="All">All Categories</option>
          {filters.categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="input-field flex-1">
            <option value="All">All Levels</option>
            {filters.difficulties.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setBookmarkedOnly((v) => !v)}
            className={`px-3 rounded-xl border transition shrink-0 ${
              bookmarkedOnly
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
            }`}
            title="Show bookmarked only"
          >
            <Bookmark className={`w-4 h-4 ${bookmarkedOnly ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center h-60">
          <Loader2 className="w-6 h-6 animate-spin text-brand-600" />
        </div>
      ) : questions.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No questions match your current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const isOpen = Boolean(expanded[q.id]);
            return (
              <div key={q.id} className="card p-5 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">
                        {q.role}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {q.category}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                        {q.difficulty}
                      </span>
                      <span className="text-xs text-slate-400">· {q.topic}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                      {q.question_text}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleBookmark(q.id)}
                      className={`p-2 rounded-xl border transition ${
                        q.is_bookmarked
                          ? 'bg-brand-50 text-brand-600 border-brand-200'
                          : 'bg-white text-slate-400 border-slate-200 hover:text-slate-600'
                      }`}
                      title="Bookmark question"
                    >
                      <Bookmark className={`w-4 h-4 ${q.is_bookmarked ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => handlePracticeOne(q)}
                      disabled={startingId === q.id}
                      className="btn-primary py-2 px-3 text-xs"
                    >
                      {startingId === q.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      Practice
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => setExpanded((p) => ({ ...p, [q.id]: !p[q.id] }))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-600"
                >
                  {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  {isOpen ? 'Hide answer guide' : 'Show hints & sample answer'}
                </button>

                {isOpen && (
                  <div className="pt-3 border-t border-slate-100 space-y-3 text-xs sm:text-sm">
                    {q.expected_keywords?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-xs font-semibold text-slate-500">Target concepts:</span>
                        {q.expected_keywords.map((kw) => (
                          <span key={kw} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px]">
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700 leading-relaxed">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Strong Sample Answer
                      </p>
                      {q.sample_answer}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
