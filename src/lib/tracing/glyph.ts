/**
 * Font-glyph helpers (browser only): fit a script's font onto the 4-line
 * grid, draw a letter's glyph, and generate starter stroke paths by thinning
 * the glyph down to its centre lines.
 */
import { simplify, toStroke, type XY } from "./geometry";
import { scriptInfo, type GlyphFit, type ScriptId, type Stroke, type TracingLetter } from "./types";

const FONT_VARS = { latin: "--font-andika", telugu: "--font-telugu", devanagari: "--font-devanagari" } as const;
const FALLBACK = { latin: "Andika, sans-serif", telugu: "'Noto Sans Telugu', sans-serif", devanagari: "'Noto Sans Devanagari', sans-serif" } as const;
/** Reference letter fitted between the script's two main lines (see ScriptInfo.twoLine). */
const REF: Record<ScriptId, string> = { "en-upper": "H", "en-lower": "x", te: "వ", hi: "क", num: "0" };
export const PAD = 20;

export function fontFamily(script: ScriptId): string {
  const f = scriptInfo(script).font;
  if (typeof document === "undefined") return FALLBACK[f];
  const v = getComputedStyle(document.documentElement).getPropertyValue(FONT_VARS[f]).trim();
  return v || FALLBACK[f];
}

export async function ensureFonts(scripts: ScriptId[]) {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all(
    scripts.map((s) => document.fonts.load(`100px ${fontFamily(s)}`, REF[s]).catch(() => [])),
  );
}

const measureCtx = () => {
  const c = document.createElement("canvas");
  return c.getContext("2d")!;
};

export interface ScriptFit {
  family: string;
  /** Font size (letter units) */
  size: number;
  /** Baseline y (letter units) */
  baseline: number;
}

const fitCache = new Map<string, ScriptFit>();

/** Font size + baseline that put the script's reference letter between its two main lines. */
export function scriptFit(script: ScriptId): ScriptFit {
  const family = fontFamily(script);
  const cacheKey = `${script}|${family}`;
  const hit = fitCache.get(cacheKey);
  if (hit) return hit;
  const ctx = measureCtx();
  ctx.font = `100px ${family}`;
  const m = ctx.measureText(REF[script]);
  const asc = m.actualBoundingBoxAscent || 50;
  const desc = Math.max(0, m.actualBoundingBoxDescent || 0);
  const [top, bottom] = scriptInfo(script).twoLine;
  const k = (bottom - top) / (asc + desc);
  const fit = { family, size: 100 * k, baseline: top + asc * k };
  fitCache.set(cacheKey, fit);
  return fit;
}

export interface GlyphLayout {
  family: string;
  size: number;
  /** text origin x/y in letter units */
  x: number;
  y: number;
  /** letter box width */
  width: number;
}

export function glyphLayout(letter: Pick<TracingLetter, "script" | "char">, g: GlyphFit): GlyphLayout {
  const fit = scriptFit(letter.script);
  const size = fit.size * (g.scale || 1);
  const ctx = measureCtx();
  ctx.font = `${size}px ${fit.family}`;
  const m = ctx.measureText(letter.char);
  const left = m.actualBoundingBoxLeft || 0;
  const right = m.actualBoundingBoxRight || m.width;
  const inkW = left + right;
  // keep the baseline anchored when scaling
  return { family: fit.family, size, x: PAD + left + g.dx, y: fit.baseline + g.dy, width: Math.round(inkW + PAD * 2) };
}

export function drawGlyph(ctx: CanvasRenderingContext2D, char: string, l: GlyphLayout) {
  ctx.font = `${l.size}px ${l.family}`;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(char, l.x, l.y);
}

// ---------------------------------------------------------------------------
// Skeleton → starter strokes

function zhangSuen(img: Uint8Array, w: number, h: number) {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : img[y * w + x]);
  let changed = true;
  const del: number[] = [];
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      del.length = 0;
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          if (!img[y * w + x]) continue;
          const p = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
          const b = p.reduce((s, v) => s + v, 0);
          if (b < 2 || b > 6) continue;
          let a = 0;
          for (let i = 0; i < 8; i++) if (!p[i] && p[(i + 1) % 8]) a++;
          if (a !== 1) continue;
          if (pass === 0 ? p[0] * p[2] * p[4] || p[2] * p[4] * p[6] : p[0] * p[2] * p[6] || p[0] * p[4] * p[6]) continue;
          del.push(y * w + x);
        }
      }
      for (const i of del) img[i] = 0;
      if (del.length) changed = true;
    }
  }
}

function tracePaths(img: Uint8Array, w: number, h: number): XY[][] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && img[y * w + x] === 1;
  // Neighbours with redundant diagonals pruned, so junctions don't form tiny triangles.
  const nbrs = (i: number) => {
    const x = i % w, y = (i / w) | 0;
    const out: number[] = [];
    const orth: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (const [dx, dy] of orth) if (on(x + dx, y + dy)) out.push((y + dy) * w + x + dx);
    const diag: [number, number][] = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of diag) if (on(x + dx, y + dy) && !on(x + dx, y) && !on(x, y + dy)) out.push((y + dy) * w + x + dx);
    return out;
  };
  const pixels: number[] = [];
  for (let i = 0; i < img.length; i++) if (img[i]) pixels.push(i);
  const deg = new Map<number, number>();
  for (const p of pixels) deg.set(p, nbrs(p).length);
  const used = new Set<string>();
  const ek = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const paths: XY[][] = [];
  const walk = (start: number) => {
    for (const first of nbrs(start)) {
      if (used.has(ek(start, first))) continue;
      const path = [start, first];
      used.add(ek(start, first));
      let cur = first;
      while (deg.get(cur) === 2) {
        const next = nbrs(cur).find((n) => !used.has(ek(cur, n)));
        if (next == null) break;
        used.add(ek(cur, next));
        path.push(next);
        cur = next;
      }
      paths.push(path.map((i) => ({ x: i % w, y: (i / w) | 0 })));
    }
  };
  for (const p of pixels) if (deg.get(p) === 1) walk(p);
  for (const p of pixels) if ((deg.get(p) ?? 0) > 2) walk(p);
  for (const p of pixels) walk(p); // closed loops
  return paths;
}

const angle = (a: XY, b: XY) => Math.atan2(b.y - a.y, b.x - a.x);
const near = (a: XY, b: XY, d = 4) => Math.hypot(a.x - b.x, a.y - b.y) <= d;

/** Joins paths that meet end-to-end while continuing in roughly the same direction. */
function mergePaths(paths: XY[][]): XY[][] {
  const list = paths.map((p) => [...p]);
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        for (const flipA of [false, true]) {
          for (const flipB of [false, true]) {
            const a = flipA ? [...list[i]].reverse() : list[i];
            const b = flipB ? [...list[j]].reverse() : list[j];
            const ae = a[a.length - 1];
            if (!near(ae, b[0])) continue;
            const ta = angle(a[Math.max(0, a.length - 6)], ae);
            const tb = angle(b[0], b[Math.min(b.length - 1, 5)]);
            const diff = Math.abs(((ta - tb + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
            if (diff > Math.PI / 3.5) continue;
            list[i] = [...a, ...b.slice(1)];
            list.splice(j, 1);
            merged = true;
            break outer;
          }
        }
      }
    }
  }
  return list;
}

const strokeCache = new Map<string, Stroke[]>();

/** Starter strokes for a letter that has no authored paths, from its font glyph. */
/**
 * `detail` is the simplify tolerance in letter units: small = follows the font
 * closely (many points), larger = fewer points that are easier to edit.
 */
export function strokesFromGlyph(letter: Pick<TracingLetter, "script" | "char">, g: GlyphFit, detail = 2.2): Stroke[] {
  const l = glyphLayout(letter, g);
  const cacheKey = `${letter.script}|${letter.char}|${l.family}|${g.dx}|${g.dy}|${g.scale}|${detail}`;
  const hit = strokeCache.get(cacheKey);
  if (hit) return hit;
  const W = l.width + PAD * 2;
  const H = 340;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.translate(PAD, PAD); // allow negative overshoot
  drawGlyph(ctx, letter.char, l);
  const data = ctx.getImageData(0, 0, W, H).data;
  const img = new Uint8Array(W * H);
  for (let i = 0; i < img.length; i++) img[i] = data[i * 4 + 3] > 110 ? 1 : 0;
  zhangSuen(img, W, H);
  const raw = mergePaths(tracePaths(img, W, H))
    .map((p) => p.map((q) => ({ x: q.x - PAD, y: q.y - PAD })))
    .filter((p) => p.length >= 10);
  const strokes = raw
    .map((p) => {
      // Start each stroke at its upper-left end.
      const a = p[0], b = p[p.length - 1];
      const ordered = a.y + a.x * 0.4 <= b.y + b.x * 0.4 ? p : [...p].reverse();
      return simplify(ordered, detail);
    })
    .sort((a, b) => a[0].y + a[0].x * 0.5 - (b[0].y + b[0].x * 0.5))
    .map(toStroke);
  strokeCache.set(cacheKey, strokes);
  return strokes;
}
