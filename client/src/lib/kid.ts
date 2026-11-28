/**
 * Kid-facing constants: profile colors, avatars, grade labels and
 * grade-based difficulty. Everything that scales with a child's level
 * reads from `levelFor(grade)` so difficulty stays consistent app-wide.
 */

export interface KidColor {
  key: string;
  label: string;
  hue: number;
  sat: string;
  swatch: string; // hex for previews / theme-color meta
}

export const KID_COLORS: KidColor[] = [
  { key: "grape", label: "Grape", hue: 262, sat: "83%", swatch: "#8b5cf6" },
  { key: "ocean", label: "Ocean", hue: 205, sat: "90%", swatch: "#0ea5e9" },
  { key: "mint", label: "Mint", hue: 160, sat: "75%", swatch: "#10b981" },
  { key: "berry", label: "Berry", hue: 330, sat: "80%", swatch: "#ec4899" },
  { key: "tangerine", label: "Tangerine", hue: 22, sat: "92%", swatch: "#f97316" },
  { key: "sky", label: "Sky", hue: 230, sat: "85%", swatch: "#6366f1" },
];

export const colorFor = (key?: string) =>
  KID_COLORS.find((c) => c.key === key) ?? KID_COLORS[0];

export function applyKidColor(key?: string) {
  const c = colorFor(key);
  const root = document.documentElement;
  root.style.setProperty("--kid-h", String(c.hue));
  root.style.setProperty("--kid-s", c.sat);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", c.swatch);
}

export const AVATARS = [
  "🦊", "🐼", "🐯", "🦁", "🐸", "🐵", "🐨", "🐰",
  "🦄", "🐲", "🐙", "🦖", "🐧", "🐝", "🦉", "🚀",
];

export const GRADES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export const gradeLabel = (g: number) =>
  g === 0 ? "Kindergarten" : `Grade ${g}`;
export const gradeShort = (g: number) => (g === 0 ? "K" : `G${g}`);

export type Op = "+" | "-" | "×" | "÷";

export interface Level {
  /** Largest operand for + / − */
  addMax: number;
  /** Largest factor for × / ÷ (0 = not yet) */
  mulMax: number;
  ops: Op[];
  /** Largest number used in counting / number sense games */
  countMax: number;
  /** Seconds for timed speed games */
  speedSeconds: number;
}

export function levelFor(grade: number): Level {
  switch (Math.max(0, Math.min(8, grade))) {
    case 0:
      return { addMax: 5, mulMax: 0, ops: ["+"], countMax: 10, speedSeconds: 75 };
    case 1:
      return { addMax: 10, mulMax: 0, ops: ["+", "-"], countMax: 20, speedSeconds: 60 };
    case 2:
      return { addMax: 20, mulMax: 5, ops: ["+", "-"], countMax: 50, speedSeconds: 60 };
    case 3:
      return { addMax: 50, mulMax: 10, ops: ["+", "-", "×"], countMax: 100, speedSeconds: 60 };
    case 4:
      return { addMax: 100, mulMax: 12, ops: ["+", "-", "×", "÷"], countMax: 200, speedSeconds: 60 };
    case 5:
      return { addMax: 250, mulMax: 12, ops: ["+", "-", "×", "÷"], countMax: 500, speedSeconds: 50 };
    default:
      return { addMax: 500, mulMax: 15, ops: ["+", "-", "×", "÷"], countMax: 1000, speedSeconds: 45 };
  }
}

// ---- random helpers ----
export const rand = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export interface Fact {
  a: number;
  b: number;
  op: Op;
  answer: number;
  text: string;
}

/** A single grade-appropriate arithmetic fact (always whole, non-negative). */
export function makeFact(grade: number, ops?: Op[]): Fact {
  const lv = levelFor(grade);
  const allowed = (ops ?? lv.ops).filter((o) => lv.mulMax > 0 || (o !== "×" && o !== "÷"));
  const op: Op = pick<Op>(allowed.length ? allowed : ["+"]);
  let a = 0, b = 0, answer = 0;
  switch (op) {
    case "+":
      a = rand(0, lv.addMax);
      b = rand(0, lv.addMax);
      answer = a + b;
      break;
    case "-":
      a = rand(1, lv.addMax);
      b = rand(0, a);
      answer = a - b;
      break;
    case "×":
      a = rand(1, lv.mulMax);
      b = rand(1, lv.mulMax);
      answer = a * b;
      break;
    case "÷":
      b = rand(1, lv.mulMax);
      answer = rand(1, lv.mulMax);
      a = b * answer;
      break;
  }
  return { a, b, op, answer, text: `${a} ${op === "-" ? "−" : op} ${b}` };
}

/** Plausible wrong answers near the correct one. */
export function distractors(answer: number, count: number, spread = 5): number[] {
  const set = new Set<number>();
  let guard = 0;
  while (set.size < count && guard++ < 200) {
    const delta = rand(1, Math.max(2, spread)) * (Math.random() < 0.5 ? -1 : 1);
    const v = answer + delta;
    if (v >= 0 && v !== answer) set.add(v);
  }
  let n = answer + 1;
  while (set.size < count) {
    if (n !== answer) set.add(n);
    n++;
  }
  return [...set];
}

export function choicesFor(answer: number, count = 4): number[] {
  const spread = Math.max(3, Math.round(Math.abs(answer) * 0.2));
  return shuffle([answer, ...distractors(answer, count - 1, spread)]);
}
