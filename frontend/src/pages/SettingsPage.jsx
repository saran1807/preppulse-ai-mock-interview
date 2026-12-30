import { useEffect, useState } from 'react';
import { Save, CheckCircle2, Database, Cpu, ExternalLink, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { healthAPI } from '../api/client';

const ROLES = [
  'Full-Stack Engineer',
  'Frontend React Developer',
  'Backend FastAPI Developer',
  'System Design',
  'Data Engineer',
  'Behavioral / HR',
  'Product Manager',
];

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [targetRole, setTargetRole] = useState(user?.target_role || 'Full-Stack Engineer');
  const [experienceLevel, setExperienceLevel] = useState(user?.experience_level || 'Mid-Level');
  const [voiceEnabled, setVoiceEnabled] = useState(Boolean(user?.voice_enabled));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    healthAPI.check().then((res) => setHealth(res.data)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({
        full_name: fullName,
        target_role: targetRole,
        experience_level: experienceLevel,
        voice_enabled: voiceEnabled,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Profile &amp; System Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Update your target role preferences and inspect backend API/SQL status.
        </p>
      </div>

      <form onSubmit={handleSave} className="card p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
            <input type="email" value={user?.email || ''} disabled className="input-field bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Role</label>
            <select value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className="input-field">
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Experience Level</label>
            <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)} className="input-field">
              <option value="Junior">Junior</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
            </select>
          </div>
          <div className="flex items-center gap-3 pt-5">
            <input
              id="voiceToggle"
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => setVoiceEnabled(e.target.checked)}
              className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
            />
            <label htmlFor="voiceToggle" className="text-sm font-medium text-slate-700">
              Enable voice features by default
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-primary px-5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
              <CheckCircle2 className="w-4 h-4" /> Saved
            </span>
          )}
        </div>
      </form>

      {/* System Diagnostics Card — great to show in an interview! */}
      <div className="card p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Backend System Status</h2>
        {health ? (
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Database className="w-3.5 h-3.5 text-emerald-600" /> SQL Database
              </div>
              <div className="font-bold text-slate-900 mt-1 uppercase">{health.database}</div>
              <div className="text-[11px] text-slate-500">{health.question_bank_count} seeded questions</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Cpu className="w-3.5 h-3.5 text-brand-600" /> AI Engine Mode
              </div>
              <div className="font-bold text-slate-900 mt-1">{health.ai_provider}</div>
              <div className="text-[11px] text-slate-500">Set GEMINI_API_KEY in .env for LLM</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-semibold text-slate-500">FastAPI OpenAPI Docs</div>
              <a
                href={`${import.meta.env.VITE_API_URL || ''}/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-brand-600 hover:text-brand-700 mt-1 text-sm"
              >
                Open /docs <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <div className="text-[11px] text-slate-500">API v{health.version}</div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Checking backend health...</p>
        )}
      </div>
    </div>
  );
}
