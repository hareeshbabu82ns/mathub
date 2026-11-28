import { useEffect, useState } from "react";
import { describeStroke, sampleStroke, type XY } from "./geometry";
import { drawGlyph, ensureFonts, glyphLayout, strokesFromGlyph, type GlyphLayout } from "./glyph";
import { strokeToPath } from "./geometry";
import type { Stroke, TracingLetter } from "./types";

export interface ResolvedLetter {
  letter: TracingLetter;
  strokes: Stroke[];
  samples: XY[][];
  width: number;
  layout: GlyphLayout | null;
  instructions: string[];
  /** strokes came from the font skeleton (not authored) */
  autoStrokes: boolean;
}

export async function resolveLetter(letter: TracingLetter): Promise<ResolvedLetter> {
  if (letter.useGlyph) await ensureFonts([letter.script]);
  const layout = letter.useGlyph ? glyphLayout(letter, letter.glyph) : null;
  const autoStrokes = !letter.strokes?.length && !!layout;
  const strokes = letter.strokes?.length ? letter.strokes : layout ? strokesFromGlyph(letter, letter.glyph) : [];
  return {
    letter,
    strokes,
    samples: strokes.map((s) => sampleStroke(s)),
    width: layout ? layout.width : letter.width,
    layout,
    instructions: strokes.map((s, i) => letter.instructions?.[i]?.trim() || describeStroke(s, i, strokes.length)),
    autoStrokes,
  };
}

export function useResolvedLetter(letter: TracingLetter | undefined) {
  const [state, setState] = useState<ResolvedLetter | null>(null);
  useEffect(() => {
    let live = true;
    if (!letter) return;
    resolveLetter(letter).then((r) => live && setState(r));
    return () => {
      live = false;
    };
  }, [letter]);
  return letter && state?.letter === letter ? state : null;
}

/** Offscreen "lane" bitmap: ink is inside when the pixel under it is painted. */
export interface LaneMask {
  inside: (x: number, y: number) => boolean;
}

export const VIEW_PAD_X = 20;
export const VIEW_PAD_Y = 30;

export function buildMask(r: Pick<ResolvedLetter, "strokes" | "width" | "layout" | "letter">, lane: number): LaneMask {
  const W = Math.ceil(r.width + VIEW_PAD_X * 2);
  const H = 360;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(VIEW_PAD_X, VIEW_PAD_Y);
  ctx.strokeStyle = "#000";
  ctx.fillStyle = "#000";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = lane * 2;
  for (const s of r.strokes) {
    if (s.length === 2 && s[0][0] === s[1][0] && Math.abs(s[0][1] - s[1][1]) < 10) {
      ctx.beginPath();
      ctx.arc(s[0][0], s[0][1], lane * 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else ctx.stroke(new Path2D(strokeToPath(s)));
  }
  if (r.layout) {
    drawGlyph(ctx, r.letter.char, r.layout);
    ctx.lineWidth = lane * 1.2;
    ctx.font = `${r.layout.size}px ${r.layout.family}`;
    ctx.strokeText(r.letter.char, r.layout.x, r.layout.y);
  }
  const data = ctx.getImageData(0, 0, W, H).data;
  return {
    inside: (x, y) => {
      const px = Math.round(x + VIEW_PAD_X);
      const py = Math.round(y + VIEW_PAD_Y);
      if (px < 0 || py < 0 || px >= W || py >= H) return false;
      return data[(py * W + px) * 4 + 3] > 0;
    },
  };
}
