/** Top bar for games: timer bar + score bubble. */
export function HUD({
  left,
  total,
  score,
  scoreLabel = "⭐",
  extra,
}: {
  left?: number;
  total?: number;
  score?: number | string;
  scoreLabel?: string;
  extra?: React.ReactNode;
}) {
  const pct = left !== undefined && total ? (left / total) * 100 : null;
  return (
    <div className="mb-4 flex items-center gap-3">
      {pct !== null && (
        <div className="flex flex-1 items-center gap-2">
          <span className="text-xl">⏱️</span>
          <div className="h-4 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-linear ${
                pct < 20 ? "bg-red-500" : pct < 50 ? "bg-amber-400" : "bg-emerald-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className={`w-8 text-right font-bold tabular-nums ${left! <= 5 ? "text-red-500 animate-pulse" : ""}`}>
            {left}
          </span>
        </div>
      )}
      {extra}
      {score !== undefined && (
        <div className="rounded-full bg-secondary px-4 py-1 text-lg font-bold text-secondary-foreground tabular-nums">
          {scoreLabel} {score}
        </div>
      )}
    </div>
  );
}
