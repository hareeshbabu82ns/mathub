import { strokeToPath } from "../../lib/tracing/geometry";
import { VIEW_PAD_X, VIEW_PAD_Y, type ResolvedLetter } from "../../lib/tracing/resolve";
import type { Ruling as RulingKind } from "../../lib/tracing/types";
import { scriptInfo } from "../../lib/tracing/types";
import { Ruling } from "./Ruling";

export const viewBoxFor = (width: number) => `${-VIEW_PAD_X} ${-VIEW_PAD_Y} ${width + VIEW_PAD_X * 2} 360`;

/** The traceable "lane": a soft wide band along each stroke, plus the font glyph for Indic letters. */
export function Lane({ r, lane, glyphOpacity = 1 }: { r: ResolvedLetter; lane: number; glyphOpacity?: number }) {
  return (
    <g aria-hidden>
      {r.strokes.map((s, i) => (
        <path key={i} d={strokeToPath(s)} fill="none" stroke="hsl(var(--primary-soft))" strokeWidth={lane * 2} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {r.layout && (
        <text
          x={r.layout.x}
          y={r.layout.y}
          fontFamily={r.layout.family}
          fontSize={r.layout.size}
          fill="hsl(var(--muted-foreground) / 0.28)"
          opacity={glyphOpacity}
          style={{ userSelect: "none" }}
        >
          {r.letter.char}
        </text>
      )}
    </g>
  );
}

/** Small static preview (letter grids, page designer). */
export function LetterArt({ r, ruling = "4", className = "" }: { r: ResolvedLetter; ruling?: RulingKind; className?: string }) {
  return (
    <svg viewBox={viewBoxFor(r.width)} className={className} role="img" aria-label={r.letter.char}>
      <Ruling kind={ruling} x1={-VIEW_PAD_X} x2={r.width + VIEW_PAD_X} twoLine={scriptInfo(r.letter.script).twoLine} weight={4} />
      {r.layout ? (
        <text x={r.layout.x} y={r.layout.y} fontFamily={r.layout.family} fontSize={r.layout.size} fill="currentColor">
          {r.letter.char}
        </text>
      ) : (
        r.strokes.map((s, i) => <path key={i} d={strokeToPath(s)} fill="none" stroke="currentColor" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />)
      )}
    </svg>
  );
}
