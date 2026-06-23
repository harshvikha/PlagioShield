export default function SeverityBadge({ level, size = 'sm' }) {
  const classes = {
    Low:      'bg-green-50 text-green-700 border-green-200',
    Moderate: 'bg-amber-50 text-amber-700 border-amber-200',
    High:     'bg-orange-50 text-orange-700 border-orange-200',
    Critical: 'bg-red-50 text-red-700 border-red-200',
  }[level] || 'bg-slate-50 text-slate-700 border-slate-200';

  const pad = size === 'lg' ? 'px-3.5 py-1.5 text-sm' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center rounded-full border font-semibold ${classes} ${pad}`}>
      {level}
    </span>
  );
}
