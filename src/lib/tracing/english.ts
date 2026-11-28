import type { Pt, Stroke } from "./types";

/** Points along an ellipse arc. Angles in degrees, 0 = 3 o'clock, increasing = clockwise on screen. */
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, step = 15): Pt[] {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [Math.round(cx + rx * Math.cos(a)), Math.round(cy + ry * Math.sin(a))] as Pt;
  });
}
const L = (x1: number, y1: number, x2: number, y2: number): Stroke => [[x1, y1], [x2, y2]];
/** Marks the last point of a run as a sharp corner. */
const c = (pts: Pt[]): Pt[] => {
  const last = pts[pts.length - 1];
  pts[pts.length - 1] = [last[0], last[1], 1];
  return pts;
};
const dot = (x: number, y: number): Stroke => [[x, y], [x, y + 6]];

type Def = { width: number; strokes: Stroke[] };

/**
 * Hand-authored stroke order for school-style print letters. Letters listed in
 * ON_GLYPH (below) are drawn loosely and stretched onto their font glyph; the
 * rest are drawn in place on the glyph already.
 */
const LOWER_DRAWN: Record<string, Def> = {
  a: { width: 133, strokes: [arc(64, 150, 35, 44, -30, -390), L(100, 104, 100, 200)] },
  b: { width: 131, strokes: [L(30, 44, 30, 200), arc(66, 150, 36, 44, 180, 540)] },
  c: { width: 105, strokes: [arc(58, 150, 46, 50, -40, -320)] },
  d: { width: 138, strokes: [arc(65, 150, 36, 44, -30, -390), L(102, 44, 102, 200)] },
  e: { width: 105, strokes: [[[12, 150], ...c([[100, 150]]), ...arc(56, 150, 44, 50, -15, -320)]] },
  f: { width: 115, strokes: [[...arc(73, 78, 24, 28, -45, -180), [49, 200]], L(22, 110, 88, 110)] },
  g: { width: 127, strokes: [arc(63, 149, 34, 43, -30, -390), [[97, 104], [97, 208], [90, 226], [78, 236], [61, 238], [44, 235], [33, 229]]] },
  h: { width: 129, strokes: [L(30, 46, 30, 200), [...arc(65, 150, 35, 44, 180, 360), [100, 200]]] },
  i: { width: 40, strokes: [L(20, 100, 20, 200), dot(20, 55)] },
  j: { width: 80, strokes: [[[62, 100], ...arc(32, 258, 30, 40, 0, 165)], dot(62, 55)] },
  k: { width: 127, strokes: [L(30, 44, 30, 200), [[92, 104], ...c([[40, 148]]), [96, 198]]] },
  l: { width: 30, strokes: [L(15, 0, 15, 200)] },
  m: {
    width: 178,
    strokes: [L(33, 102, 33, 200), [...arc(62, 150, 29, 44, 180, 360), [91, 200]], [...arc(120, 150, 28, 44, 180, 360), [148, 200]]],
  },
  n: { width: 133, strokes: [L(33, 102, 33, 200), [...arc(68, 150, 35, 44, 180, 360), [104, 200]]] },
  o: { width: 110, strokes: [arc(55, 150, 45, 50, -60, -420)] },
  p: { width: 135, strokes: [L(34, 102, 34, 246), arc(70, 150, 36, 44, 180, 540)] },
  q: { width: 128, strokes: [arc(63, 150, 34, 44, -30, -390), L(97, 104, 97, 246)] },
  r: { width: 85, strokes: [L(12, 100, 12, 200), arc(50, 148, 38, 42, 180, 310)] },
  s: {
    width: 100,
    strokes: [[[90, 115], [65, 101], [36, 102], [18, 122], [36, 145], [66, 156], [88, 176], [74, 196], [40, 200], [12, 186]]],
  },
  t: { width: 112, strokes: [[[49, 73], ...arc(71, 174, 22, 20, 180, 30)], L(22, 110, 90, 110)] },
  u: { width: 134, strokes: [[[31, 102], ...arc(64, 150, 33, 44, 180, 0)], L(98, 102, 98, 200)] },
  v: { width: 110, strokes: [[[10, 100], [55, 200, 1], [100, 100]]] },
  w: { width: 145, strokes: [[[10, 100], [42, 200, 1], [72, 120, 1], [102, 200, 1], [134, 100]]] },
  x: { width: 108, strokes: [L(12, 100, 96, 200), L(96, 100, 12, 200)] },
  y: { width: 144, strokes: [L(35, 104, 78, 202), [[113, 104], [80, 200], [72, 220], [60, 234], [42, 238], [24, 231]]] },
  z: { width: 108, strokes: [[[12, 100], [96, 100, 1], [12, 200, 1], [96, 200]]] },
};

const UPPER_DRAWN: Record<string, Def> = {
  A: { width: 160, strokes: [L(80, 0, 10, 200), L(80, 0, 150, 200), L(38, 125, 122, 125)] },
  B: {
    width: 145,
    strokes: [L(14, 0, 14, 200), [[14, 0], [70, 0], ...c(arc(70, 48, 44, 48, -90, 90)), [14, 96]], [[14, 98], [76, 98], ...c(arc(76, 149, 50, 51, -90, 90)), [14, 200]]],
  },
  C: { width: 180, strokes: [arc(100, 100, 88, 100, -40, -320)] },
  D: { width: 170, strokes: [L(14, 0, 14, 200), [[14, 0], [62, 0], ...c(arc(62, 100, 94, 100, -90, 90)), [14, 200]]] },
  E: { width: 140, strokes: [L(15, 0, 15, 200), L(15, 0, 128, 0), L(15, 100, 110, 100), L(15, 200, 128, 200)] },
  F: { width: 130, strokes: [L(15, 0, 15, 200), L(15, 0, 125, 0), L(15, 100, 108, 100)] },
  G: { width: 202, strokes: [[...arc(101, 100, 68, 91, -50, -300), [162, 168], ...c([[171, 110]]), [112, 110]]] },
  H: { width: 160, strokes: [L(15, 0, 15, 200), L(145, 0, 145, 200), L(15, 100, 145, 100)] },
  I: { width: 120, strokes: [L(60, 0, 60, 200), L(15, 0, 105, 0), L(15, 200, 105, 200)] },
  J: { width: 130, strokes: [[[112, 0], [112, 140], ...arc(64, 140, 48, 58, 0, 170)]] },
  K: { width: 150, strokes: [L(15, 0, 15, 200), [[140, 0], [17, 110, 1], [140, 200]]] },
  L: { width: 135, strokes: [[[15, 0], [15, 200, 1], [125, 200]]] },
  M: { width: 239, strokes: [L(38, 6, 32, 200), [[38, 6], [119, 186, 1], [200, 6]], L(200, 6, 206, 200)] },
  N: { width: 160, strokes: [L(15, 0, 15, 200), L(15, 0, 145, 200), L(145, 0, 145, 200)] },
  O: { width: 190, strokes: [arc(95, 100, 83, 100, -90, -450)] },
  P: { width: 145, strokes: [L(15, 0, 15, 200), [[15, 0], [80, 0], ...c(arc(80, 52, 50, 52, -90, 90)), [15, 104]]] },
  Q: { width: 226, strokes: [arc(105, 100, 70, 88, -90, -450), L(128, 155, 192, 224)] },
  R: { width: 155, strokes: [L(15, 0, 15, 200), [[15, 0], [80, 0], ...c(arc(80, 52, 50, 52, -90, 90)), [15, 104]], L(78, 104, 145, 200)] },
  S: {
    width: 175,
    strokes: [[[160, 30], [130, 5], [90, 0], [46, 8], [20, 40], [32, 74], [76, 95], [126, 110], [160, 140], [154, 180], [114, 200], [64, 200], [20, 180]]],
  },
  T: { width: 160, strokes: [L(10, 0, 150, 0), L(80, 0, 80, 200)] },
  U: { width: 170, strokes: [[[15, 0], [15, 130], ...arc(85, 130, 70, 70, 180, 0), [155, 0]]] },
  V: { width: 170, strokes: [[[10, 0], [85, 200, 1], [160, 0]]] },
  W: { width: 210, strokes: [[[10, 0], [55, 200, 1], [105, 40, 1], [155, 200, 1], [200, 0]]] },
  X: { width: 165, strokes: [L(15, 0, 150, 200), L(150, 0, 15, 200)] },
  Y: { width: 160, strokes: [L(10, 0, 80, 100), [[150, 0], [80, 100, 1], [80, 200]]] },
  Z: { width: 165, strokes: [[[15, 0], [150, 0, 1], [15, 200, 1], [150, 200]]] },
};

/** Numerals 0–9, written between line 1 (top) and the baseline like capitals. */
const DIGITS_DRAWN: Record<string, Def> = {
  "0": { width: 125, strokes: [arc(62, 100, 50, 100, -90, -450)] },
  "1": { width: 150, strokes: [[[22, 42], ...c([[76, 4]]), [76, 186]], L(24, 186, 128, 186)] },
  "2": { width: 125, strokes: [[...arc(60, 52, 46, 50, -165, 30), ...c([[12, 200]]), [114, 200]]] },
  "3": { width: 120, strokes: [[...c(arc(56, 50, 42, 48, -160, 90)), ...arc(56, 149, 48, 51, -90, 160).slice(1)]] },
  "4": { width: 130, strokes: [[[84, 0], ...c([[10, 140]]), [122, 140]], L(90, 40, 90, 200)] },
  "5": { width: 120, strokes: [[[104, 0], ...c([[24, 0]]), ...c([[18, 88]]), ...arc(60, 140, 48, 60, -125, 155)]] },
  "6": { width: 173, strokes: [[[136, 22], [110, 12], [80, 14], [55, 30], [40, 58], [34, 95], ...arc(86, 139, 53, 50, 180, 540)]] },
  "7": { width: 120, strokes: [[[10, 0], ...c([[110, 0]]), [42, 200]]] },
  "8": { width: 120, strokes: [arc(60, 48, 38, 48, -90, -450), arc(60, 150, 48, 50, -90, 270)] },
  "9": { width: 173, strokes: [[...arc(86, 60, 54, 48, 0, -360), [140, 100], [135, 135], [124, 162], [105, 182], [78, 190], [38, 179]]] },
};

type Box = [x0: number, y0: number, x1: number, y1: number, width: number];

/**
 * Where each drawn letter sits on its Andika glyph — the font the editor shows as
 * the guide and the writing pages print. Each entry is the centre-line box the
 * strokes are stretched to (half a pen width inside the glyph's ink, except at
 * stem ends) and the letter-box width. Measured from the font outlines.
 */
const ON_GLYPH: Record<string, Box> = {
  A: [35, 0, 182, 200, 217], B: [35, 14, 139, 186, 174], C: [35, 12, 160, 188, 195], D: [35, 14, 163, 186, 198], E: [35, 15, 125, 185, 161],
  F: [35, 15, 124, 200, 159], H: [35, 0, 159, 200, 195], I: [35, 15, 97, 185, 132], J: [35, 0, 107, 188, 142], K: [35, 0, 151, 200, 187],
  L: [35, 0, 123, 185, 158], N: [35, 0, 163, 200, 198], O: [35, 12, 175, 188, 211], P: [35, 14, 135, 200, 171],
  R: [35, 14, 153, 200, 189], S: [35, 12, 137, 188, 173], T: [35, 15, 163, 200, 198], U: [35, 0, 155, 188, 190], V: [35, 0, 179, 200, 215],
  W: [35, 0, 275, 200, 311], X: [35, 0, 172, 200, 207], Y: [35, 0, 173, 200, 208], Z: [35, 15, 150, 185, 185],
  c: [31, 109, 90, 191, 121], e: [31, 109, 97, 191, 128], i: [31, 55, 34, 200, 65], j: [31, 55, 71, 235, 102], l: [31, 43, 31, 200, 62],
  o: [31, 109, 102, 191, 133], r: [31, 109, 85, 200, 116], s: [31, 109, 84, 191, 115], v: [31, 100, 110, 200, 141], w: [31, 100, 152, 200, 183],
  x: [31, 100, 106, 200, 137], z: [31, 111, 91, 189, 122],
  "0": [35, 15, 140, 185, 175], "2": [35, 15, 132, 182, 167], "3": [35, 15, 135, 185, 170], "4": [35, 1, 142, 197, 177], "5": [35, 18, 128, 185, 163],
  "7": [35, 18, 136, 197, 171], "8": [35, 15, 140, 185, 175],
};

/** Stretch a drawn letter's points so they fill `box` (a zero-width side is centred). */
function fitTo(d: Def, box: Box | undefined): Def {
  if (!box) return d;
  const pts = d.strokes.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const [ax0, ax1, ay0, ay1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const map = (v: number, a0: number, a1: number, b0: number, b1: number) => Math.round(a1 - a0 < 1 ? (b0 + b1) / 2 : b0 + ((v - a0) * (b1 - b0)) / (a1 - a0));
  return {
    width: box[4],
    strokes: d.strokes.map((st) => st.map((p) => [map(p[0], ax0, ax1, box[0], box[2]), map(p[1], ay0, ay1, box[1], box[3]), ...p.slice(2)] as Pt)),
  };
}
const onGlyph = (defs: Record<string, Def>) => Object.fromEntries(Object.entries(defs).map(([ch, d]) => [ch, fitTo(d, ON_GLYPH[ch])]));

export const LOWER = onGlyph(LOWER_DRAWN);
export const UPPER = onGlyph(UPPER_DRAWN);
export const DIGITS = onGlyph(DIGITS_DRAWN);
