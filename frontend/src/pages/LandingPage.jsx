import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Mic,
  BarChart3,
  FileText,
  ShieldCheck,
  Database,
  ArrowRight,
  CheckCircle2,
  Code2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();

  const handleDemo = async () => {
    try {
      await loginDemo();
      navigate('/dashboard');
    } catch {
      navigate('/auth');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">PrepPulse</span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-brand-50 text-brand-700">
              AI
            </span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary">
                Go to Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/auth" className="btn-secondary hidden sm:inline-flex">
                  Sign in
                </Link>
                <button onClick={handleDemo} className="btn-primary">
                  Try Live Demo <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-brand-100/70 via-slate-50 to-slate-50 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-200/80 shadow-sm text-xs font-semibold text-brand-700 mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Full-Stack AI Platform · React + FastAPI + SQL
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Ace your next interview with{' '}
              <span className="bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-transparent">
                real-time AI coaching
              </span>
            </h1>
            <p className="mt-6 text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Practice role-specific technical, behavioral, and system design interviews with voice
              transcription, resume skill parsing, instant rubric scoring, STAR analysis, and deep
              analytics stored in SQL.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button onClick={handleDemo} className="btn-primary w-full sm:w-auto px-7 py-3.5 text-base">
                Launch Demo Account <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/auth" className="btn-secondary w-full sm:w-auto px-7 py-3.5 text-base">
                Create Free Account
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Works out-of-the-box (Zero API key required)
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Optional Gemini / OpenAI LLM integration
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Voice-to-Text &amp; TTS built in
              </span>
            </div>
          </div>

          {/* Preview Metrics Card */}
          <div className="mt-14 max-w-5xl mx-auto card p-6 sm:p-8 bg-white/90 backdrop-blur shadow-xl shadow-slate-200/60">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Curated Question Bank', value: '25+', sub: '6 Engineering Roles' },
                { label: 'Scoring Dimensions', value: '4', sub: 'Tech, Clarity, Depth, Match' },
                { label: 'API Layer', value: 'FastAPI', sub: 'OpenAPI + Pydantic v2' },
                { label: 'Database Layer', value: 'SQL', sub: 'SQLAlchemy (SQLite / Postgres)' },
              ].map((stat) => (
                <div key={stat.label} className="text-center p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">{stat.value}</div>
                  <div className="text-xs font-semibold text-brand-700 mt-1">{stat.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{stat.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold tracking-tight">Everything you need to prepare fast</h2>
          <p className="mt-3 text-slate-600">
            Engineered as a complete, production-style full-stack application you can both use tonight and demo in tomorrow&apos;s interview.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Mic,
              title: 'Voice + Text Interview Room',
              desc: 'Answer out loud using browser Web Speech API transcription or type with an integrated code scratchpad and countdown timer.',
              color: 'bg-indigo-50 text-indigo-600',
            },
            {
              icon: FileText,
              title: 'Resume & JD Skill Parsing',
              desc: 'Upload a PDF/TXT resume or paste a job description. FastAPI extracts core skills and tailors questions automatically.',
              color: 'bg-violet-50 text-violet-600',
            },
            {
              icon: BarChart3,
              title: 'Analytics & Score Trends',
              desc: 'Track readiness over time with Recharts line/bar visualizations, dimension breakdowns, streaks, and hire-readiness verdicts.',
              color: 'bg-emerald-50 text-emerald-600',
            },
            {
              icon: Code2,
              title: 'Dual-Mode AI Evaluator',
              desc: 'Instant rubric grading, STAR detection, filler-word tracking, and keyword matching offline — or plug in Gemini/OpenAI keys.',
              color: 'bg-amber-50 text-amber-600',
            },
            {
              icon: ShieldCheck,
              title: 'JWT Auth & Bcrypt Security',
              desc: 'Protected REST endpoints, bcrypt password hashing, Pydantic v2 validation, CORS controls, and clean dependency injection.',
              color: 'bg-sky-50 text-sky-600',
            },
            {
              icon: Database,
              title: 'Normalized Relational SQL',
              desc: 'Foreign-key SQLAlchemy schema for users, question banks, sessions, answers, and bookmarks — works on SQLite or PostgreSQL.',
              color: 'bg-rose-50 text-rose-600',
            },
          ].map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="card p-6 hover:shadow-md transition">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
        PrepPulse AI Mock Interview Platform · Built with React, FastAPI &amp; SQLAlchemy
      </footer>
    </div>
  );
}
