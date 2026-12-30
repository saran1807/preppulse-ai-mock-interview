import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  UploadCloud,
  FileText,
  Clock,
  Layers,
  Loader2,
  ArrowRight,
  X,
} from 'lucide-react';
import { interviewAPI, resumeAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  'Full-Stack Engineer',
  'Frontend React Developer',
  'Backend FastAPI Developer',
  'System Design',
  'Data Engineer',
  'Behavioral / HR',
  'Product Manager',
];

const DIFFICULTIES = ['Junior', 'Mid-Level', 'Senior'];
const TYPES = [
  { value: 'Mixed', desc: 'Balanced technical, behavioral & design' },
  { value: 'Technical', desc: 'Deep engineering, SQL, React & API concepts' },
  { value: 'Behavioral', desc: 'STAR storytelling & leadership scenarios' },
  { value: 'System Design', desc: 'Scalability, caching & architecture trade-offs' },
];

export default function NewInterviewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [title, setTitle] = useState('');
  const [role, setRole] = useState(user?.target_role || 'Full-Stack Engineer');
  const [difficulty, setDifficulty] = useState(user?.experience_level || 'Mid-Level');
  const [interviewType, setInterviewType] = useState('Mixed');
  const [questionCount, setQuestionCount] = useState(5);
  const [timePerQ, setTimePerQ] = useState(180);
  const [jobDescription, setJobDescription] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [extractedSkills, setExtractedSkills] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { data } = await resumeAPI.parse(file);
      setResumeFileName(data.filename);
      setResumeText(data.extracted_text);
      setExtractedSkills(data.extracted_skills || []);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Could not parse resume file.');
    } finally {
      setUploading(false);
    }
  };

  const clearResume = () => {
    setResumeFileName('');
    setResumeText('');
    setExtractedSkills([]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleStart = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const { data } = await interviewAPI.create({
        title: title.trim() || undefined,
        role,
        difficulty,
        interview_type: interviewType,
        question_count: Number(questionCount),
        time_per_question_sec: Number(timePerQ),
        job_description: jobDescription,
        resume_text: resumeText,
      });
      navigate(`/interview/${data.id}`);
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to start interview session.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Configure Mock Interview
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Tailor the role, difficulty, format, and optional resume context to simulate your upcoming interview.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleStart} className="space-y-6">
        {/* Core Config */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Layers className="w-4 h-4 text-brand-600" />
            Session Setup
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Session Title <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Tomorrow's Full-Stack Technical Round"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} className="input-field">
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Difficulty Level</label>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-semibold border transition ${
                      difficulty === d
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Interview Format</label>
            <div className="grid sm:grid-cols-2 gap-3">
              {TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setInterviewType(t.value)}
                  className={`text-left p-3.5 rounded-xl border transition ${
                    interviewType === t.value
                      ? 'bg-brand-50/70 border-brand-500 ring-1 ring-brand-500/30'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900">{t.value}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Number of Questions</label>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="input-field"
              >
                <option value={3}>3 Questions (~10 min quick warm-up)</option>
                <option value={5}>5 Questions (~18 min standard mock)</option>
                <option value={8}>8 Questions (~30 min full simulation)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Timer Per Question
              </label>
              <select
                value={timePerQ}
                onChange={(e) => setTimePerQ(Number(e.target.value))}
                className="input-field"
              >
                <option value={120}>2 minutes</option>
                <option value={180}>3 minutes (recommended)</option>
                <option value={300}>5 minutes</option>
                <option value={600}>10 minutes (system design)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Resume & JD Context */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="w-4 h-4 text-brand-600" />
            Personalize with Resume &amp; Job Description{' '}
            <span className="text-xs font-normal text-slate-400">(optional)</span>
          </div>

          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-brand-400 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50/60"
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleFileUpload}
              className="hidden"
            />
            {uploading ? (
              <div className="flex items-center justify-center gap-2 text-sm text-brand-600 font-medium">
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting skills from resume...
              </div>
            ) : resumeFileName ? (
              <div className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-700">
                <FileText className="w-4 h-4" />
                {resumeFileName} parsed successfully
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    clearResume();
                  }}
                  className="ml-2 p-1 rounded-full hover:bg-emerald-100 text-emerald-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div>
                <UploadCloud className="w-8 h-8 text-brand-500 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">
                  Click to upload your resume (.pdf, .txt, .md)
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Skills are matched to prioritize relevant interview questions
                </p>
              </div>
            )}
          </div>

          {extractedSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Detected Skills:</p>
              <div className="flex flex-wrap gap-1.5">
                {extractedSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-100 text-xs font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Job Description Snippet
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste key responsibilities or tech stack (e.g., React, FastAPI, PostgreSQL, REST APIs, JWT auth)..."
              className="input-field resize-y"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button type="submit" disabled={creating} className="btn-primary px-7 py-3.5 text-base">
            {creating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Interview...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Start Live Interview
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
