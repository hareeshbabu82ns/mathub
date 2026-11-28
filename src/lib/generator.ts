/**
 * Constraint-based arithmetic question generator, shared by quick tests, the
 * grown-ups' custom generator and assigned tests.
 *
 * Rules it enforces (in order of how hard it tries):
 *   - hard: operand ranges, answer range, no negatives, no remainders,
 *     no carrying / borrowing when asked
 *   - no duplicate questions (3 + 5 and 5 + 3 count as the same)
 *   - few "trivial" questions: anything with a 0, or × 1 / ÷ 1
 *   - no "a ○ a" questions like 4 + 4 or 7 − 7
 *   - spread operands so one number isn't reused while others are free
 * When the ranges are too small to satisfy everything, soft rules are relaxed
 * one at a time and a warning is returned.
 */
import type { Question } from "../types";
import { shuffle } from "./kid";

export type GenOp = "+" | "-" | "×" | "÷";
export const GEN_OPS: GenOp[] = ["+", "-", "×", "÷"];
export const OP_LABEL: Record<GenOp, string> = { "+": "Add", "-": "Take away", "×": "Times", "÷": "Share" };
export const opSymbol = (op: string) => (op === "-" ? "−" : op);

export interface Range {
  min: number;
  max: number;
}

/** How many questions with a 0 (or × 1 / ÷ 1) are allowed. */
export type ZeroRule = "none" | "few" | "any";
/** "result": 3 + 4 = ?   "missing": 3 + ? = 7   "mixed": both */
export type GenFormat = "result" | "missing" | "mixed";

export interface GenConfig {
  ops: GenOp[];
  count: number;
  /** First and second number for + and − */
  a: Range;
  b: Range;
  /** Factors for × and ÷. For ÷, `ma` is the answer and `mb` the number you divide by, so it always comes out whole. */
  ma: Range;
  mb: Range;
  /** Optional answer limits */
  result?: Partial<Range>;
  /** Addition without carrying (each column sums below 10) */
  noCarry?: boolean;
  /** Subtraction without borrowing (each column of the top number is bigger) */
  noBorrow?: boolean;
  zero: ZeroRule;
  /** No repeated questions (counting flipped ones as the same) */
  noRepeat: boolean;
  /** Avoid 4 + 4, 7 − 7 … */
  noSame: boolean;
  /** Don't reuse an operand while the range still has unused numbers */
  spread: boolean;
  format: GenFormat;
  /** 0 = kid types the answer, otherwise number of multiple-choice options */
  choices: 0 | 3 | 4;
}

export const DEFAULT_CONFIG: GenConfig = {
  ops: ["+"],
  count: 10,
  a: { min: 1, max: 10 },
  b: { min: 1, max: 10 },
  ma: { min: 2, max: 10 },
  mb: { min: 2, max: 10 },
  zero: "few",
  noRepeat: true,
  noSame: true,
  spread: true,
  format: "result",
  choices: 0,
};

export interface GenResult {
  questions: Question[];
  warnings: string[];
}

const clampRange = (r: Range): Range => {
  const min = Math.max(0, Math.round(Math.min(r.min, r.max)));
  const max = Math.max(0, Math.round(Math.max(r.min, r.max)));
  return { min, max };
};

const randIn = (r: Range) => r.min + Math.floor(Math.random() * (r.max - r.min + 1));

interface Fact {
  a: number;
  b: number;
  op: GenOp;
  answer: number;
}

const digits = (n: number) => String(n).split("").reverse().map(Number);

function hasCarry(a: number, b: number) {
  const da = digits(a), db = digits(b);
  for (let i = 0; i < Math.max(da.length, db.length); i++) if ((da[i] ?? 0) + (db[i] ?? 0) >= 10) return true;
  return false;
}

function hasBorrow(a: number, b: number) {
  const da = digits(a), db = digits(b);
  for (let i = 0; i < db.length; i++) if ((da[i] ?? 0) < db[i]) return true;
  return false;
}

/** Builds one fact from the two picked numbers, or null if it breaks a hard rule. */
function makeFact(op: GenOp, x: number, y: number, cfg: GenConfig): Fact | null {
  let a = x, b = y, answer: number;
  switch (op) {
    case "+":
      answer = a + b;
      if (cfg.noCarry && hasCarry(a, b)) return null;
      break;
    case "-":
      if (b > a) [a, b] = [b, a];
      answer = a - b;
      if (cfg.noBorrow && hasBorrow(a, b)) return null;
      break;
    case "×":
      answer = a * b;
      break;
    case "÷":
      // x is the answer, y the divisor → dividend = x·y (always whole)
      if (y === 0) return null;
      a = x * y;
      b = y;
      answer = x;
      break;
  }
  if (cfg.result?.min != null && answer < cfg.result.min) return null;
  if (cfg.result?.max != null && answer > cfg.result.max) return null;
  return { a, b, op, answer };
}

/** Same question regardless of order for + and ×. */
const keyOf = (f: Fact) => (f.op === "+" || f.op === "×" ? `${f.op}:${Math.min(f.a, f.b)}:${Math.max(f.a, f.b)}` : `${f.op}:${f.a}:${f.b}`);
const isTrivial = (f: Fact) => f.a === 0 || f.b === 0 || f.answer === 0 || ((f.op === "×" || f.op === "÷") && (f.a === 1 || f.b === 1));
const isSame = (f: Fact) => f.a === f.b;

export const zeroQuota = (rule: ZeroRule, count: number) => (rule === "none" ? 0 : rule === "few" ? Math.floor(count / 10) : count);

const ENUM_LIMIT = 40_000;
const rangesFor = (cfg: GenConfig, op: GenOp): [Range, Range] =>
  op === "×" || op === "÷" ? [clampRange(cfg.ma ?? cfg.a), clampRange(cfg.mb ?? cfg.b)] : [clampRange(cfg.a), clampRange(cfg.b)];

/** Every valid fact for one operation, or null if the space is too big to list. */
function enumerate(cfg: GenConfig, op: GenOp): Fact[] | null {
  const [a, b] = rangesFor(cfg, op);
  if ((a.max - a.min + 1) * (b.max - b.min + 1) > ENUM_LIMIT) return null;
  const seen = new Set<string>();
  const out: Fact[] = [];
  for (let x = a.min; x <= a.max; x++)
    for (let y = b.min; y <= b.max; y++) {
      const f = makeFact(op, x, y, cfg);
      if (!f) continue;
      const k = keyOf(f);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(f);
    }
  return out;
}

export interface PoolInfo {
  /** Unique questions possible (null = more than we bothered to count) */
  unique: number | null;
  /** Of those, how many avoid 0 / ×1 and a ○ a */
  nice: number | null;
}

/** For the live preview: how many different questions these settings allow. */
export function poolInfo(cfg: GenConfig): PoolInfo {
  const ops = cfg.ops.length ? cfg.ops : (["+"] as GenOp[]);
  let unique = 0, nice = 0;
  for (const op of ops) {
    const all = enumerate(cfg, op);
    if (!all) return { unique: null, nice: null };
    unique += all.length;
    nice += all.filter((f) => !isTrivial(f) && !(cfg.noSame && isSame(f))).length;
  }
  return { unique, nice };
}

/** The numbers a kid "sees" in a fact, for spreading them out. */
const shown = (f: Fact) => (f.op === "÷" ? [f.answer, f.b] : [f.a, f.b]);

function pickFacts(cfg: GenConfig, warnings: string[]): Fact[] {
  const count = Math.max(1, Math.min(200, Math.round(cfg.count)));
  const ops = cfg.ops.length ? cfg.ops : (["+"] as GenOp[]);
  const pools = new Map(ops.map((op) => [op, enumerate(cfg, op)] as const));
  const distinct = new Set<number>();
  for (const op of ops) for (const r of rangesFor(cfg, op)) for (let n = r.min; n <= Math.min(r.max, r.min + 2000); n++) distinct.add(n);

  const draw = (op: GenOp): Fact | null => {
    const pool = pools.get(op);
    if (pool) return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    const [a, b] = rangesFor(cfg, op);
    for (let t = 0; t < 30; t++) {
      const f = makeFact(op, randIn(a), randIn(b), cfg);
      if (f) return f;
    }
    return null;
  };

  const out: Fact[] = [];
  const keys = new Set<string>();
  const used = new Map<number, number>();
  let trivial = 0;
  const quota = zeroQuota(cfg.zero, count);
  // Spread questions evenly across the chosen operations, in a random order.
  const opOrder: GenOp[] = [];
  while (opOrder.length < count) opOrder.push(...shuffle(ops));

  // Pass 0 = every rule; each later pass drops one more soft rule.
  const relaxOrder = ["spread", "same", "trivial", "repeat"] as const;
  const active = { spread: cfg.spread, same: cfg.noSame, trivial: true, repeat: cfg.noRepeat };
  for (let pass = 0; pass <= relaxOrder.length && out.length < count; pass++) {
    if (pass > 0) {
      const dropped = relaxOrder[pass - 1];
      // Reusing numbers in a small range is expected — only the other relaxations are worth a warning.
      if (active[dropped] && dropped !== "spread") {
        warnings.push(
          {
            spread: "",
            same: "Some questions use the same number twice (like 4 + 4).",
            trivial: "More questions with 0 or 1 than asked — widen the range to avoid them.",
            repeat: "Not enough different questions, so some repeat. Widen the number range.",
          }[dropped]
        );
      }
      active[dropped] = false;
    }
    for (let t = 0; t < count * 300 && out.length < count; t++) {
      const op = pass === relaxOrder.length || t % 3 !== 2 ? opOrder[out.length] : ops[Math.floor(Math.random() * ops.length)];
      const f = draw(op);
      if (!f) continue;
      if (active.repeat && keys.has(keyOf(f))) continue;
      if (active.trivial && isTrivial(f) && trivial >= quota) continue;
      if (active.same && isSame(f)) continue;
      if (active.spread) {
        const limit = Math.ceil(((out.length + 1) * 2) / Math.max(1, distinct.size));
        if (shown(f).some((n) => (used.get(n) ?? 0) >= limit)) continue;
      }
      out.push(f);
      keys.add(keyOf(f));
      if (isTrivial(f)) trivial++;
      for (const n of shown(f)) used.set(n, (used.get(n) ?? 0) + 1);
    }
  }
  if (!out.length) warnings.push("No questions fit these settings — check the number and answer ranges.");
  return shuffle(out);
}

/** Wrong answers close to the right one (never negative, never equal). */
export function nearMisses(answer: number, n: number, max = Infinity): number[] {
  const spread = Math.max(3, Math.round(Math.abs(answer) * 0.2));
  const set = new Set<number>();
  const candidates = shuffle([1, -1, 2, -2, 10, -10, ...Array.from({ length: spread }, (_, i) => i + 3), ...Array.from({ length: spread }, (_, i) => -(i + 3))]);
  for (const d of candidates) {
    if (set.size >= n) break;
    const v = answer + d;
    if (v >= 0 && v <= max && v !== answer) set.add(v);
  }
  // Tiny ranges: fill with the nearest unused numbers, below first if we're at the top.
  for (let d = 1; set.size < n && d < 1000; d++) {
    for (const v of [answer - d, answer + d]) if (set.size < n && v >= 0 && (v <= max || answer + d > max + n) && v !== answer) set.add(v);
  }
  return [...set];
}

/**
 * Positions (0..n-1) for the correct answer in each of `count` questions,
 * spread evenly and shuffled so the right answer isn't always in one spot.
 */
export function answerSlots(count: number, n: number): number[] {
  const slots: number[] = [];
  while (slots.length < count) slots.push(...shuffle(Array.from({ length: n }, (_, i) => i)));
  return shuffle(slots.slice(0, count));
}

/** Choices with the answer at `slot` and near misses around it. */
export function placeChoices(answer: number, n: number, slot: number, max?: number): string[] {
  const wrong = shuffle(nearMisses(answer, n - 1, max));
  const out = wrong.map(String);
  out.splice(Math.min(slot, out.length), 0, String(answer));
  return out;
}

/** Generates quiz questions for a config. */
export function generate(cfg: GenConfig): GenResult {
  const warnings: string[] = [];
  const facts = pickFacts(cfg, warnings);
  const slots = cfg.choices ? answerSlots(facts.length, cfg.choices) : [];
  const questions = facts.map((f, i): Question => {
    const missing = cfg.format === "missing" || (cfg.format === "mixed" && i % 2 === 1);
    const sym = opSymbol(f.op);
    const q: Question = missing
      ? { operand1: f.a, operand2: f.b, operation: f.op, prompt: `${f.a} ${sym} ? = ${f.answer}`, result: f.b }
      : { operand1: f.a, operand2: f.b, operation: f.op, result: f.answer };
    if (cfg.choices) q.choices = placeChoices(Number(q.result), cfg.choices, slots[i]);
    return q;
  });
  return { questions, warnings };
}

/** Digit-count shortcut → range (1-digit = 1–9, 2-digit = 10–99 …). */
export const digitRange = (d: number): Range => (d <= 1 ? { min: 1, max: 9 } : { min: 10 ** (d - 1), max: 10 ** d - 1 });

/** Grade-appropriate starting point for the generator. */
export function configForGrade(grade: number, ops?: GenOp[]): GenConfig {
  const g = Math.min(6, Math.max(0, grade));
  const add = [5, 10, 20, 50, 100, 250, 500][g];
  const mul = [0, 0, 5, 10, 12, 12, 15][g];
  const def: GenOp[] = g === 0 ? ["+"] : g <= 2 ? ["+", "-"] : g === 3 ? ["+", "-", "×"] : ["+", "-", "×", "÷"];
  const chosen = (ops ?? def).filter((o) => mul > 0 || (o !== "×" && o !== "÷"));
  return {
    ...DEFAULT_CONFIG,
    ops: chosen.length ? chosen : ["+"],
    a: { min: g === 0 ? 0 : 1, max: add },
    b: { min: g === 0 ? 0 : 1, max: add },
    ma: { min: 1, max: Math.max(2, mul) },
    mb: { min: 1, max: Math.max(2, mul) },
  };
}

/** Options grown-ups can change per kid (stored on Profile.settings). */
export interface KidQuizSettings {
  /** Questions in a quick test */
  count: number;
  zero: ZeroRule;
}

export const DEFAULT_KID_QUIZ: KidQuizSettings = { count: 10, zero: "few" };

export const kidQuizSettings = (raw: unknown): KidQuizSettings => {
  const r = (raw && typeof raw === "object" ? (raw as { quiz?: Partial<KidQuizSettings> }).quiz : null) ?? {};
  return { ...DEFAULT_KID_QUIZ, ...r };
};
