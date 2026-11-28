import type { Pt, Stroke } from "./types";

export interface XY {
  x: number;
  y: number;
}

/** Splits a stroke at sharp corners into smooth runs. */
function runs(stroke: Stroke): XY[][] {
  const out: XY[][] = [];
  let cur: XY[] = [];
  stroke.forEach((p, i) => {
    cur.push({ x: p[0], y: p[1] });
    if (p[2] === 1 && i > 0 && i < stroke.length - 1) {
      out.push(cur);
      cur = [{ x: p[0], y: p[1] }];
    }
  });
  if (cur.length) out.push(cur);
  return out;
}

/** SVG path data (Catmull-Rom → cubic Bézier) for a stroke. */
export function strokeToPath(stroke: Stroke): string {
  if (!stroke.length) return "";
  let d = `M${stroke[0][0]} ${stroke[0][1]}`;
  for (const r of runs(stroke)) {
    if (r.length === 1) continue;
    for (let i = 0; i < r.length - 1; i++) {
      const p0 = r[i - 1] ?? r[i];
      const p1 = r[i];
      const p2 = r[i + 1];
      const p3 = r[i + 2] ?? p2;
      const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
      const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
      d += ` C${r1(c1.x)} ${r1(c1.y)} ${r1(c2.x)} ${r1(c2.y)} ${p2.x} ${p2.y}`;
    }
  }
  return d;
}
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Dense, evenly spaced points along a stroke (≈ `spacing` units apart). */
export function sampleStroke(stroke: Stroke, spacing = 3): XY[] {
  const pts: XY[] = [];
  for (const r of runs(stroke)) {
    if (r.length === 1) {
      pts.push(r[0]);
      continue;
    }
    for (let i = 0; i < r.length - 1; i++) {
      const p0 = r[i - 1] ?? r[i];
      const p1 = r[i];
      const p2 = r[i + 1];
      const p3 = r[i + 2] ?? p2;
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const n = Math.max(1, Math.ceil(len / spacing));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const t2 = t * t;
        const t3 = t2 * t;
        // Uniform Catmull-Rom
        const f = (a: number, b: number, c: number, d: number) =>
          0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        pts.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
      }
    }
    const last = r[r.length - 1];
    pts.push(last);
  }
  // Even out spacing.
  const out: XY[] = [pts[0]];
  for (const p of pts) {
    const q = out[out.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) >= spacing * 0.8) out.push(p);
  }
  const end = pts[pts.length - 1];
  if (out[out.length - 1] !== end) out.push(end);
  return out;
}

export const pathLength = (pts: XY[]) => pts.reduce((n, p, i) => (i ? n + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);

/** Ramer–Douglas–Peucker simplification. */
export function simplify(pts: XY[], eps: number): XY[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1;
  let max = 0;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i].x - dx * pts[i].y + b.x * a.y - b.y * a.x) / len;
    if (d > max) {
      max = d;
      idx = i;
    }
  }
  if (max <= eps) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), eps).slice(0, -1), ...simplify(pts.slice(idx), eps)];
}

export const toStroke = (pts: XY[]): Stroke => pts.map((p) => [Math.round(p.x), Math.round(p.y)] as Pt);

// ---------------------------------------------------------------------------
// Spoken / written instructions generated from a stroke's shape.

const lineName = (y: number) => {
  if (y < 50) return "the top line";
  if (y < 150) return "the middle line";
  if (y < 250) return "the bottom line";
  return "below the bottom line";
};

const dirWord = (dx: number, dy: number) => {
  const ang = (Math.atan2(dy, dx) * 180) / Math.PI; // 0 = right, 90 = down
  const dirs: [number, string][] = [
    [0, "straight across to the right"],
    [45, "slanting down to the right"],
    [90, "straight down"],
    [135, "slanting down to the left"],
    [180, "straight across to the left"],
    [-135, "slanting up to the left"],
    [-90, "straight up"],
    [-45, "slanting up to the right"],
  ];
  let best = dirs[0];
  for (const d of dirs) {
    const diff = Math.abs((((ang - d[0]) % 360) + 540) % 360 - 180);
    const bestDiff = Math.abs((((ang - best[0]) % 360) + 540) % 360 - 180);
    if (diff < bestDiff) best = d;
  }
  return best[1];
};

export function describeStroke(stroke: Stroke, index: number, total: number): string {
  const pts = sampleStroke(stroke, 4);
  const a = pts[0];
  const b = pts[pts.length - 1];
  const len = pathLength(pts);
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  const lead = total > 1 ? `${["First", "Next", "Then", "Now", "After that", "Next"][Math.min(index, 5)]}, ` : "";
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (len < 14) return cap(`${lead}make a little dot.`);
  const start = `start at the green dot near ${lineName(a.y)}`;
  if (chord < len * 0.25) return cap(`${lead}${start} and go all the way around in a circle.`);
  // Turn direction of the first half tells us which way a curve bends.
  let turn = 0;
  for (let i = 2; i < pts.length; i++) {
    const p = pts[i - 2], q = pts[i - 1], r = pts[i];
    turn += (q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x);
  }
  if (len > chord * 1.35) {
    const way = turn < 0 ? "curving up and around to the left" : "curving around to the right";
    return cap(`${lead}${start}, then go ${way} and stop at ${lineName(b.y)}.`);
  }
  const dir = dirWord(b.x - a.x, b.y - a.y);
  if (lineName(a.y) === lineName(b.y) && dir.includes("across")) return cap(`${lead}${start} and go ${dir} along ${lineName(b.y)}.`);
  return cap(`${lead}${start} and go ${dir} to ${lineName(b.y)}.`);
}
