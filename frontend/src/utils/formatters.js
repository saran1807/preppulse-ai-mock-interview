export function formatTime(seconds = 0) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getScoreColor(score) {
  if (score === null || score === undefined) return 'text-slate-500';
  if (score >= 85) return 'text-emerald-600';
  if (score >= 70) return 'text-brand-600';
  if (score >= 55) return 'text-amber-600';
  return 'text-rose-600';
}

export function getVerdictBadge(verdict) {
  switch (verdict) {
    case 'Strong Hire':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Hire':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Leaning Hire':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Needs Practice':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function downloadSessionMarkdown(session) {
  const lines = [
    `# ${session.title}`,
    `- **Role:** ${session.role}`,
    `- **Difficulty:** ${session.difficulty}`,
    `- **Type:** ${session.interview_type}`,
    `- **Overall Score:** ${session.overall_score ?? 'N/A'}/100 (${session.readiness_verdict ?? 'Pending'})`,
    `- **Date:** ${formatDate(session.completed_at || session.started_at)}`,
    '',
    `## Executive Summary`,
    session.summary_feedback || '—',
    '',
    `## Top Strengths`,
    ...(session.top_strengths || []).map((s) => `- ${s}`),
    '',
    `## Areas to Improve`,
    ...(session.improvement_areas || []).map((a) => `- ${a}`),
    '',
    `## Question-by-Question Breakdown`,
  ];

  (session.answers || []).forEach((a) => {
    lines.push(
      '',
      `### Q${a.question_order}: ${a.topic} (${a.category} · ${a.score ?? 0}/100)`,
      `**Question:** ${a.question_text}`,
      '',
      `**Your Answer:** ${a.is_skipped ? '_Skipped_' : a.user_answer || '_None_'}`,
      '',
      `**AI Feedback:** ${a.ai_feedback || '—'}`,
      '',
      `**Sample Strong Answer:** ${a.sample_answer || '—'}`
    );
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `preppulse-report-${session.id}.md`;
  link.click();
  URL.revokeObjectURL(url);
}
