/**
 * Number line drawing used by quiz questions and Learn lessons.
 * Draws ticks from `min` to `max`, optional hop arcs from `start`, circled
 * marks, and (when `onPick` is set) lets the kid tap a number.
 */
export interface NumberLineProps {
  min: number;
  max: number;
  start?: number;
  /** Signed hops drawn one after another from `start` */
  jumps?: number[];
  /** Hide the label where the hops end (it's the answer) */
  hideEnd?: boolean;
  marks?: number[];
  /** Number shown as picked / highlighted */
  picked?: number | null;
  onPick?: (n: number) => void;
  className?: string;
}

export function NumberLine({ min, max, start, jumps = [], hideEnd, marks = [], picked, onPick, className = "" }: NumberLineProps) {
  const span = Math.max(1, max - min);
  // Tick every number up to 20 numbers, otherwise every 5 or 10.
  const step = span <= 20 ? 1 : span <= 60 ? 5 : 10;
  const labelEvery = span <= 10 ? 1 : span <= 20 ? (onPick ? 1 : 2) : step;
  const W = 340, pad = 18, y = 92;
  const x = (n: number) => pad + ((n - min) * (W - pad * 2)) / span;

  const hops: { from: number; to: number }[] = [];
  if (start != null) {
    let at = start;
    for (const j of jumps) {
      hops.push({ from: at, to: at + j });
      at += j;
    }
  }
  const end = hops.length ? hops[hops.length - 1].to : null;
  const ticks: number[] = [];
  for (let n = min; n <= max; n += 1) ticks.push(n);

  return (
    <svg viewBox={`0 0 ${W} 130`} className={`w-full select-none ${className}`} role="img" aria-label={`number line from ${min} to ${max}`}>
      <line x1={pad - 8} x2={W - pad + 8} y1={y} y2={y} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <path d={`M${W - pad + 8} ${y} l-8 -6 v12 z`} fill="currentColor" />
      <path d={`M${pad - 8} ${y} l8 -6 v12 z`} fill="currentColor" />
      {hops.map((h, i) => {
        const x1 = x(h.from), x2 = x(h.to);
        const mid = (x1 + x2) / 2;
        const lift = Math.min(60, 18 + Math.abs(x2 - x1) * 0.45);
        return (
          <g key={i} className="text-primary">
            <path d={`M${x1} ${y - 4} Q${mid} ${y - lift} ${x2} ${y - 4}`} fill="none" stroke="currentColor" strokeWidth={3} strokeDasharray="6 4" />
            <path d={`M${x2} ${y - 4} l${h.to > h.from ? -9 : 9} -5 l0 8 z`} fill="currentColor" />
            <text x={mid} y={y - lift / 2 - 8} textAnchor="middle" fontSize={14} fontWeight={800} fill="currentColor">
              {h.to > h.from ? `+${h.to - h.from}` : `−${h.from - h.to}`}
            </text>
          </g>
        );
      })}
      {ticks.map((n) => {
        const big = n % step === 0 || n === min || n === max;
        if (!big && step > 1) return null;
        const showLabel = (n - min) % labelEvery === 0 || n === max || n === start || marks.includes(n);
        const hidden = hideEnd && n === end && n !== start;
        const isPicked = picked === n;
        const isMark = marks.includes(n) || n === start;
        return (
          <g key={n} onClick={onPick ? () => onPick(n) : undefined} className={onPick ? "cursor-pointer" : undefined}>
            {onPick && <rect x={x(n) - 9} y={y - 26} width={18} height={60} fill="transparent" />}
            <line x1={x(n)} x2={x(n)} y1={y - 9} y2={y + 9} stroke="currentColor" strokeWidth={2.5} />
            {(isPicked || isMark) && <circle cx={x(n)} cy={y + 24} r={12} className={isPicked ? "fill-primary" : "fill-primary/20"} />}
            {(showLabel || isPicked) && !hidden && (
              <text x={x(n)} y={y + 29} textAnchor="middle" fontSize={span > 20 ? 11 : 14} fontWeight={700} className={isPicked ? "fill-primary-foreground" : "fill-current"}>
                {n}
              </text>
            )}
            {hidden && (
              <text x={x(n)} y={y + 29} textAnchor="middle" fontSize={15} fontWeight={800} className="fill-current">
                ?
              </text>
            )}
          </g>
        );
      })}
      {start != null && (
        <text x={x(start)} y={y - 14} textAnchor="middle" fontSize={22}>
          🐸
        </text>
      )}
    </svg>
  );
}
