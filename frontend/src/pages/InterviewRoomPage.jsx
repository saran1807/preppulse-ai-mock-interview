import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Lightbulb,
  Code2,
  Clock,
  Send,
  SkipForward,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Sparkles,
  AlertCircle,
  Flag,
} from 'lucide-react';
import { interviewAPI } from '../api/client';
import { formatTime, getScoreColor } from '../utils/formatters';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from '../utils/speech';

export default function InterviewRoomPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState('');

  // Timer
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Voice
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognizerRef = useRef(null);

  useEffect(() => {
    interviewAPI
      .get(id)
      .then((res) => {
        const s = res.data;
        setSession(s);
        if (s.status === 'completed') {
          navigate(`/report/${s.id}`, { replace: true });
          return;
        }
        const firstUnanswered = s.answers.findIndex((a) => !a.answered_at);
        const startIdx = firstUnanswered >= 0 ? firstUnanswered : 0;
        setCurrentIndex(startIdx);
        setAnswerText(s.answers[startIdx]?.user_answer || '');
        setCodeSnippet(s.answers[startIdx]?.code_snippet || '');
        setSecondsLeft(s.time_per_question_sec || 180);
      })
      .catch(() => setError('Interview session not found.'))
      .finally(() => setLoading(false));

    return () => {
      stopSpeaking();
      if (recognizerRef.current) {
        try {
          recognizerRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, [id, navigate]);

  const currentQuestion = session?.answers?.[currentIndex];
  const isEvaluated = Boolean(currentQuestion?.answered_at);

  // Countdown ticker while answering
  useEffect(() => {
    if (!session || isEvaluated) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [session, currentIndex, isEvaluated]);

  const switchQuestion = (idx) => {
    stopSpeaking();
    setIsSpeaking(false);
    stopRecording();
    const target = session.answers[idx];
    setCurrentIndex(idx);
    setAnswerText(target?.user_answer || '');
    setCodeSnippet(target?.code_snippet || '');
    setShowHints(false);
    setSecondsLeft(session.time_per_question_sec || 180);
    setElapsedSec(0);
    setError('');
  };

  const stopRecording = () => {
    if (recognizerRef.current) {
      try {
        recognizerRef.current.stop();
      } catch {
        // ignore
      }
      recognizerRef.current = null;
    }
    setIsRecording(false);
    setInterimText('');
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setError('Speech-to-Text is not supported in this browser. Try Chrome or Edge, or type your answer.');
      return;
    }
    setError('');
    const rec = createSpeechRecognizer({
      onResult: ({ finalText, interimText: interim }) => {
        if (finalText) {
          setAnswerText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${finalText}`);
        }
        setInterimText(interim);
      },
      onError: () => {
        stopRecording();
      },
      onEnd: () => {
        setIsRecording(false);
        setInterimText('');
      },
    });
    if (rec) {
      recognizerRef.current = rec;
      rec.start();
      setIsRecording(true);
    }
  };

  const toggleSpeakQuestion = () => {
    if (!currentQuestion) return;
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    if (!isSpeechSynthesisSupported()) return;
    setIsSpeaking(true);
    speakText(currentQuestion.question_text, () => setIsSpeaking(false));
  };

  const handleSubmit = async (skip = false) => {
    if (!currentQuestion) return;
    stopRecording();
    if (!skip && !answerText.trim() && !codeSnippet.trim()) {
      setError('Please type or dictate an answer before submitting, or click Skip.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data: updatedAnswer } = await interviewAPI.submitAnswer(session.id, currentQuestion.id, {
        user_answer: skip ? '' : answerText,
        code_snippet: skip ? '' : codeSnippet,
        time_spent_sec: elapsedSec,
        is_skipped: skip,
      });
      setSession((prev) => ({
        ...prev,
        answers: prev.answers.map((a) => (a.id === updatedAnswer.id ? updatedAnswer : a)),
      }));
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to evaluate answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = async () => {
    stopSpeaking();
    stopRecording();
    setCompleting(true);
    try {
      await interviewAPI.complete(session.id);
      navigate(`/report/${session.id}`);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not finalize session.');
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-7 h-7 animate-spin text-brand-600" />
      </div>
    );
  }

  if (!session || !currentQuestion) {
    return (
      <div className="card p-8 text-center">
        <p className="text-slate-600">{error || 'Unable to load interview session.'}</p>
      </div>
    );
  }

  const answeredCount = session.answers.filter((a) => Boolean(a.answered_at)).length;
  const progressPct = Math.round((answeredCount / session.answers.length) * 100);
  const wordCount = answerText.trim() ? answerText.trim().split(/\s+/).length : 0;
  const isLast = currentIndex === session.answers.length - 1;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Top Bar */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-50 text-brand-700">
              {session.role}
            </span>
            <span className="text-xs text-slate-400">· {session.difficulty}</span>
          </div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 mt-1">{session.title}</h1>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-mono font-bold border ${
              secondsLeft <= 30 && !isEvaluated
                ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            {formatTime(secondsLeft)}
          </div>
          <button
            onClick={handleFinish}
            disabled={completing}
            className="btn-secondary py-1.5 px-3 text-xs font-semibold"
          >
            {completing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Flag className="w-3.5 h-3.5" />}
            Finish &amp; Report
          </button>
        </div>
      </div>

      {/* Progress Dots */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-600 to-violet-600 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-semibold text-slate-600 shrink-0">
          {answeredCount}/{session.answers.length} answered
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {session.answers.map((a, idx) => (
          <button
            key={a.id}
            onClick={() => switchQuestion(idx)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              idx === currentIndex
                ? 'bg-brand-600 text-white border-brand-600'
                : a.answered_at
                ? a.is_skipped
                  ? 'bg-slate-100 text-slate-500 border-slate-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            Q{a.question_order} {a.answered_at && !a.is_skipped ? `· ${Math.round(a.score || 0)}` : ''}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Question Card */}
      <div className="card p-6 sm:p-7 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-900">AI Interviewer</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                  {currentQuestion.category}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {currentQuestion.topic}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Question {currentQuestion.question_order} of {session.answers.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleSpeakQuestion}
            className="btn-secondary py-1.5 px-3 text-xs shrink-0"
            title="Read question aloud"
          >
            {isSpeaking ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4 text-brand-600" />}
            {isSpeaking ? 'Stop Audio' : 'Read Aloud'}
          </button>
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-slate-900 leading-relaxed">
          {currentQuestion.question_text}
        </h2>

        {/* Hints toggle */}
        {currentQuestion.hints?.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setShowHints((s) => !s)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              <Lightbulb className="w-4 h-4" />
              {showHints ? 'Hide hints' : 'Need a hint? Show key talking points'}
            </button>
            {showHints && (
              <ul className="mt-2.5 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1.5">
                {currentQuestion.hints.map((h, i) => (
                  <li key={i} className="text-xs text-amber-900 flex items-start gap-2">
                    <span className="font-bold">•</span> {h}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Answer Input */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Response
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isEvaluated}
                onClick={toggleRecording}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  isRecording
                    ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-brand-600" />}
                {isRecording ? 'Stop Voice' : 'Speak Answer'}
              </button>
              <button
                type="button"
                onClick={() => setShowCode((s) => !s)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  showCode
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Code Pad
              </button>
            </div>
          </div>

          <textarea
            rows={6}
            disabled={isEvaluated}
            value={answerText + (interimText ? ` ${interimText}` : '')}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Structure your answer clearly (e.g., for behavioral use Situation → Task → Action → Result; for technical mention trade-offs, complexity, and real examples)..."
            className="input-field resize-y leading-relaxed disabled:bg-slate-50 disabled:text-slate-700"
          />

          {showCode && (
            <textarea
              rows={5}
              disabled={isEvaluated}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="// Optional SQL query, pseudocode, API schema, or architecture notes..."
              className="w-full p-3.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              {wordCount} words {wordCount > 0 && wordCount < 45 ? '· Aim for 60–150 words for deeper scoring' : ''}
            </span>
            {!isEvaluated && (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(true)}
                  className="btn-secondary py-2 px-4 text-xs"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit(false)}
                  className="btn-primary py-2.5 px-5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Evaluating...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Submit &amp; Evaluate
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Instant AI Feedback Panel */}
      {isEvaluated && (
        <div className="card p-6 border-brand-200 bg-gradient-to-br from-white to-brand-50/30 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className={`text-3xl font-extrabold ${getScoreColor(currentQuestion.score)}`}>
                {Math.round(currentQuestion.score || 0)}
                <span className="text-sm font-semibold text-slate-400">/100</span>
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Instant AI Evaluation</h3>
                <p className="text-xs text-slate-500">
                  Filler words detected: {currentQuestion.filler_word_count || 0}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                ['Tech', currentQuestion.technical_score],
                ['Clarity', currentQuestion.clarity_score],
                ['Depth', currentQuestion.depth_score],
                ['Match', currentQuestion.relevance_score],
              ].map(([label, val]) => (
                <div key={label} className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-center">
                  <div className="text-[10px] font-semibold uppercase text-slate-400">{label}</div>
                  <div className="text-xs font-extrabold text-slate-900">{Math.round(val || 0)}</div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{currentQuestion.ai_feedback}</p>

          {/* STAR Method Badges for Behavioral */}
          {currentQuestion.star_analysis && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600 mr-1">STAR Check:</span>
              {['situation', 'task', 'action', 'result'].map((part) => (
                <span
                  key={part}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize border ${
                    currentQuestion.star_analysis[part]
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                  }`}
                >
                  {part}
                </span>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-100">
              <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
              </h4>
              <ul className="space-y-1.5 text-xs text-emerald-900">
                {(currentQuestion.strengths || []).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-100">
              <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> How to Level Up
              </h4>
              <ul className="space-y-1.5 text-xs text-amber-900">
                {(currentQuestion.missing_points || []).map((m, i) => (
                  <li key={i}>• {m}</li>
                ))}
              </ul>
            </div>
          </div>

          {currentQuestion.sample_answer && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-1.5">
                Sample Strong Answer
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {currentQuestion.sample_answer}
              </p>
              {currentQuestion.follow_up_question && (
                <p className="mt-3 pt-2.5 border-t border-slate-200 text-xs text-brand-700">
                  <span className="font-bold">Likely Follow-up:</span> {currentQuestion.follow_up_question}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end">
            {!isLast ? (
              <button onClick={() => switchQuestion(currentIndex + 1)} className="btn-primary px-6">
                Next Question <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleFinish} disabled={completing} className="btn-primary px-6">
                {completing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                View Full Performance Report <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
