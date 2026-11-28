/** Small teaching pictures for Learn lessons. */

/** A group of dots, laid out in rows of five so they're easy to count. */
export function DotGroup({ n, tone = "a" }: { n: number; tone?: "a" | "b" }) {
  return (
    <div className="grid w-fit grid-cols-5 gap-1.5 rounded-2xl bg-muted p-2" aria-label={`${n} dots`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`h-6 w-6 rounded-full ${tone === "a" ? "bg-primary" : "bg-amber-400"}`} />
      ))}
    </div>
  );
}

/** Base-ten blocks: tall rods for tens, little cubes for ones. */
export function Blocks({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex items-end justify-center gap-3" aria-label={`${tens} tens and ${ones} ones`}>
      <div className="flex gap-1">
        {Array.from({ length: tens }, (_, i) => (
          <div key={i} className="grid grid-rows-10 gap-px rounded-md bg-amber-600 p-px">
            {Array.from({ length: 10 }, (_, k) => (
              <span key={k} className="h-3.5 w-4 rounded-[2px] bg-amber-400" />
            ))}
          </div>
        ))}
      </div>
      <div className="grid w-fit grid-cols-3 gap-1">
        {Array.from({ length: ones }, (_, i) => (
          <span key={i} className="h-4 w-4 rounded-[3px] border border-sky-700 bg-sky-400" />
        ))}
      </div>
    </div>
  );
}

/** Whole on top, two parts below. `b = null` shows a "?" for the missing part. */
export function BondDiagram({ whole, a, b }: { whole: number; a: number; b: number | null }) {
  const circle = "flex h-16 w-16 items-center justify-center rounded-full border-4 text-3xl font-bold";
  return (
    <div className="relative mx-auto h-44 w-56" aria-label={`number bond: ${whole} is ${a} and ${b ?? "something"}`}>
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 224 176" aria-hidden>
        <line x1="112" y1="40" x2="48" y2="136" stroke="currentColor" strokeWidth="4" />
        <line x1="112" y1="40" x2="176" y2="136" stroke="currentColor" strokeWidth="4" />
      </svg>
      <div className={`${circle} absolute left-1/2 top-0 -translate-x-1/2 border-primary bg-primary-soft`}>{whole}</div>
      <div className={`${circle} absolute bottom-0 left-4 border-amber-400 bg-card`}>{a}</div>
      <div className={`${circle} absolute bottom-0 right-4 border-amber-400 bg-card ${b == null ? "animate-wiggle" : ""}`}>{b ?? "?"}</div>
    </div>
  );
}
