export default function SimilarityBar({ value, showLabel = true }) {
  const color =
    value <= 25 ? 'bg-green-500' :
    value <= 50 ? 'bg-amber-500' :
    value <= 75 ? 'bg-orange-500' :
    'bg-red-500';

  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-700`}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-sm font-semibold text-slate-700 w-12 text-right shrink-0">
          {value?.toFixed(1)}%
        </span>
      )}
    </div>
  );
}
