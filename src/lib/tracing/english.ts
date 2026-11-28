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

/** Hand-authored stroke order for school-style print letters. */
export const LOWER: Record<string, Def> = {
  a: { width: 110, strokes: [arc(52, 150, 44, 50, -30, -390), L(98, 100, 98, 200)] },
  b: { width: 110, strokes: [L(12, 0, 12, 200), arc(56, 150, 44, 50, 180, 540)] },
  c: { width: 105, strokes: [arc(58, 150, 46, 50, -40, -320)] },
  d: { width: 110, strokes: [arc(52, 150, 44, 50, -30, -390), L(98, 0, 98, 200)] },
  e: { width: 105, strokes: [[[12, 150], ...c([[100, 150]]), ...arc(56, 150, 44, 50, -15, -320)]] },
  f: { width: 95, strokes: [[...arc(72, 40, 28, 35, -30, -180), [44, 200]], L(15, 100, 85, 100)] },
  g: { width: 110, strokes: [arc(52, 150, 44, 50, -30, -390), [[98, 100], ...arc(58, 255, 40, 42, 0, 165)]] },
  h: { width: 105, strokes: [L(12, 0, 12, 200), [...arc(54, 150, 42, 48, 180, 360), [96, 200]]] },
  i: { width: 40, strokes: [L(20, 100, 20, 200), dot(20, 55)] },
  j: { width: 80, strokes: [[[62, 100], ...arc(32, 258, 30, 40, 0, 165)], dot(62, 55)] },
  k: { width: 95, strokes: [L(12, 0, 12, 200), [[85, 100], ...c([[14, 160]]), [88, 200]]] },
  l: { width: 30, strokes: [L(15, 0, 15, 200)] },
  m: {
    width: 145,
    strokes: [L(12, 100, 12, 200), [...arc(42, 150, 30, 48, 180, 360), [72, 200]], [...arc(102, 150, 30, 48, 180, 360), [132, 200]]],
  },
  n: { width: 100, strokes: [L(12, 100, 12, 200), [...arc(52, 150, 40, 48, 180, 360), [92, 200]]] },
  o: { width: 110, strokes: [arc(55, 150, 45, 50, -60, -420)] },
  p: { width: 110, strokes: [L(12, 100, 12, 300), arc(56, 150, 44, 50, 180, 540)] },
  q: { width: 110, strokes: [arc(52, 150, 44, 50, -30, -390), L(98, 100, 98, 300)] },
  r: { width: 85, strokes: [L(12, 100, 12, 200), arc(50, 148, 38, 42, 180, 310)] },
  s: {
    width: 100,
    strokes: [[[90, 115], [65, 101], [36, 102], [18, 122], [36, 145], [66, 156], [88, 176], [74, 196], [40, 200], [12, 186]]],
  },
  t: { width: 85, strokes: [[[40, 30], ...arc(62, 180, 22, 20, 180, 70)], L(12, 100, 75, 100)] },
  u: { width: 105, strokes: [[[12, 100], ...arc(52, 152, 40, 48, 180, 0)], L(92, 100, 92, 200)] },
  v: { width: 110, strokes: [[[10, 100], [55, 200, 1], [100, 100]]] },
  w: { width: 145, strokes: [[[10, 100], [42, 200, 1], [72, 120, 1], [102, 200, 1], [134, 100]]] },
  x: { width: 108, strokes: [L(12, 100, 96, 200), L(96, 100, 12, 200)] },
  y: { width: 110, strokes: [L(10, 100, 56, 200), L(100, 100, 36, 300)] },
  z: { width: 108, strokes: [[[12, 100], [96, 100, 1], [12, 200, 1], [96, 200]]] },
};

export const UPPER: Record<string, Def> = {
  A: { width: 160, strokes: [L(80, 0, 10, 200), L(80, 0, 150, 200), L(38, 125, 122, 125)] },
  B: {
    width: 145,
    strokes: [L(14, 0, 14, 200), [[14, 0], [70, 0], ...c(arc(70, 48, 44, 48, -90, 90)), [14, 96]], [[14, 98], [76, 98], ...c(arc(76, 149, 50, 51, -90, 90)), [14, 200]]],
  },
  C: { width: 180, strokes: [arc(100, 100, 88, 100, -40, -320)] },
  D: { width: 170, strokes: [L(14, 0, 14, 200), [[14, 0], [62, 0], ...c(arc(62, 100, 94, 100, -90, 90)), [14, 200]]] },
  E: { width: 140, strokes: [L(15, 0, 15, 200), L(15, 0, 128, 0), L(15, 100, 110, 100), L(15, 200, 128, 200)] },
  F: { width: 130, strokes: [L(15, 0, 15, 200), L(15, 0, 125, 0), L(15, 100, 108, 100)] },
  G: { width: 195, strokes: [[...c(arc(100, 100, 88, 100, -40, -360)), [118, 100]]] },
  H: { width: 160, strokes: [L(15, 0, 15, 200), L(145, 0, 145, 200), L(15, 100, 145, 100)] },
  I: { width: 120, strokes: [L(60, 0, 60, 200), L(15, 0, 105, 0), L(15, 200, 105, 200)] },
  J: { width: 130, strokes: [[[112, 0], [112, 140], ...arc(64, 140, 48, 58, 0, 170)]] },
  K: { width: 150, strokes: [L(15, 0, 15, 200), [[140, 0], [17, 110, 1], [140, 200]]] },
  L: { width: 135, strokes: [[[15, 0], [15, 200, 1], [125, 200]]] },
  M: { width: 180, strokes: [L(15, 0, 15, 200), [[15, 0], [90, 140, 1], [165, 0]], L(165, 0, 165, 200)] },
  N: { width: 160, strokes: [L(15, 0, 15, 200), L(15, 0, 145, 200), L(145, 0, 145, 200)] },
  O: { width: 190, strokes: [arc(95, 100, 83, 100, -90, -450)] },
  P: { width: 145, strokes: [L(15, 0, 15, 200), [[15, 0], [80, 0], ...c(arc(80, 52, 50, 52, -90, 90)), [15, 104]]] },
  Q: { width: 195, strokes: [arc(95, 100, 83, 100, -90, -450), L(110, 140, 178, 210)] },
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
export const DIGITS: Record<string, Def> = {
  "0": { width: 125, strokes: [arc(62, 100, 50, 100, -90, -450)] },
  "1": { width: 90, strokes: [[[18, 42], ...c([[52, 0]]), [52, 200]]] },
  "2": { width: 125, strokes: [[...arc(60, 52, 46, 50, -165, 30), ...c([[12, 200]]), [114, 200]]] },
  "3": { width: 120, strokes: [[...c(arc(56, 50, 42, 48, -160, 90)), ...arc(56, 149, 48, 51, -90, 160).slice(1)]] },
  "4": { width: 130, strokes: [[[84, 0], ...c([[10, 140]]), [122, 140]], L(90, 40, 90, 200)] },
  "5": { width: 120, strokes: [[[104, 0], ...c([[24, 0]]), ...c([[18, 88]]), ...arc(60, 140, 48, 60, -125, 155)]] },
  "6": { width: 125, strokes: [[[98, 14], [70, 0], [38, 18], [18, 70], ...arc(63, 148, 46, 52, 180, 540)]] },
  "7": { width: 120, strokes: [[[10, 0], ...c([[110, 0]]), [42, 200]]] },
  "8": { width: 120, strokes: [arc(60, 48, 38, 48, -90, -450), arc(60, 150, 48, 50, -90, 270)] },
  "9": { width: 120, strokes: [arc(58, 52, 44, 52, 0, -360), L(102, 40, 102, 200)] },
};
