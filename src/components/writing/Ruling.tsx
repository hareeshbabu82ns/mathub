import type { Ruling as RulingKind } from "../../lib/tracing/types";

export const LINE_COLORS = { outer: "#60a5fa", mid: "#93c5fd", base: "#f87171" };

/**
 * Handwriting paper lines in letter coordinates.
 * 4-line: lines at 0, 100, 200 (baseline, red) and 300.
 * 2-line: just the two lines that frame the letter body (`twoLine`).
 */
export function Ruling({ kind, x1, x2, y = 0, twoLine = [100, 200], weight = 2.5 }: { kind: RulingKind; x1: number; x2: number; y?: number; twoLine?: [number, number]; weight?: number }) {
  const lines =
    kind === "4"
      ? [
          { y: 0, c: LINE_COLORS.outer, dash: undefined },
          { y: 100, c: LINE_COLORS.mid, dash: "10 8" },
          { y: 200, c: LINE_COLORS.base, dash: undefined },
          { y: 300, c: LINE_COLORS.outer, dash: undefined },
        ]
      : [
          { y: twoLine[0], c: LINE_COLORS.outer, dash: undefined },
          { y: twoLine[1], c: LINE_COLORS.base, dash: undefined },
        ];
  return (
    <g aria-hidden>
      {lines.map((l) => (
        <line key={l.y} x1={x1} x2={x2} y1={y + l.y} y2={y + l.y} stroke={l.c} strokeWidth={weight} strokeDasharray={l.dash} strokeLinecap="round" />
      ))}
    </g>
  );
}
