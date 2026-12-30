export default function ScoreRing({ score = 0, size = 96, strokeWidth = 9, label = 'Score' }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  const strokeColor =
    safeScore >= 85
      ? '#10b981'
      : safeScore >= 70
      ? '#4f46e5'
      : safeScore >= 55
      ? '#f59e0b'
      : '#f43f5e';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-extrabold text-slate-900 leading-none">
          {Math.round(safeScore)}
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 mt-0.5">
          {label}
        </span>
      </div>
    </div>
  );
}
