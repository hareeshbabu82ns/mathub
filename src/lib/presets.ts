/**
 * Quick-test presets shown on the Tests screen.
 *
 * To add a new kind of generated test, append an entry here: give it an id,
 * a look (emoji/color), the grades it suits, and a `generate(grade)` function
 * that returns `Question[]`. The quiz runner, results screen and history all
 * work automatically.
 */
import type { Question } from "../types";
import { levelFor, shuffle } from "./kid";
import { answerSlots, configForGrade, generate, placeChoices, zeroQuota, type GenOp, type ZeroRule } from "./generator";

export interface TestPreset {
  id: string;
  title: string;
  emoji: string;
  /** Tailwind gradient classes for the card */
  tint: string;
  blurb: string;
  minGrade: number;
  maxGrade?: number;
  generate: (grade: number, count?: number, opts?: PresetOptions) => Question[];
}

export interface PresetOptions {
  zero?: ZeroRule;
}

const factQuestions = (grade: number, count: number, ops: GenOp[] | undefined, opts?: PresetOptions): Question[] =>
  generate({ ...configForGrade(grade, ops), count, zero: opts?.zero ?? "few" }).questions;

/** n different numbers from [min, max], few zeros, spread out; repeats only if the range is too small. */
function distinctPicks(min: number, max: number, n: number, zero: ZeroRule = "few"): number[] {
  const all = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const zeros = zeroQuota(zero, n);
  const nonZero = shuffle(all.filter((x) => x !== 0));
  const out: number[] = [];
  let z = 0;
  while (out.length < n) {
    const pool = shuffle(nonZero.length ? nonZero : all);
    for (const x of pool) {
      if (out.length >= n) break;
      out.push(x);
    }
    if (all.includes(0) && z < zeros && out.length < n) {
      out.splice(Math.floor(Math.random() * (out.length + 1)), 0, 0);
      z++;
    }
  }
  return shuffle(out.slice(0, n));
}

/** "Start at 3, hop 4 forward" questions drawn on a number line, answers in varied spots. */
function numberLineQuestions(grade: number, n: number): Question[] {
  const max = [10, 20, 20, 50][Math.min(3, Math.max(0, grade))];
  const hopMax = [4, 6, 9, 20][Math.min(3, Math.max(0, grade))];
  const back = grade >= 1;
  const seen = new Set<string>();
  const slots = answerSlots(n, 4);
  const out: Question[] = [];
  for (let guard = 0; out.length < n && guard < n * 200; guard++) {
    const hop = 1 + Math.floor(Math.random() * hopMax);
    const forward = !back || Math.random() < 0.6;
    const start = forward ? Math.floor(Math.random() * (max - hop + 1)) : hop + Math.floor(Math.random() * (max - hop + 1));
    const end = forward ? start + hop : start - hop;
    const key = `${start}${forward ? "+" : "-"}${hop}`;
    if (seen.has(key) && guard < n * 100) continue;
    if ((start === 0 || end === 0) && guard < n * 50 && Math.random() < 0.8) continue;
    seen.add(key);
    out.push({
      operand1: start,
      operand2: hop,
      operation: forward ? "+" : "-",
      prompt: `Start at ${start}, hop ${hop} ${forward ? "forward ➡️" : "back ⬅️"}`,
      result: end,
      choices: placeChoices(end, 4, slots[out.length], max),
      visual: { kind: "numberline", min: 0, max, start, jumps: [forward ? hop : -hop], hideEnd: true },
    });
  }
  return out;
}

export const TEST_PRESETS: TestPreset[] = [
  {
    id: "add",
    title: "Adding Adventure",
    emoji: "➕",
    tint: "from-emerald-400 to-teal-500",
    blurb: "Put numbers together",
    minGrade: 0,
    generate: (g, n = 10, o) => factQuestions(g, n, ["+"], o),
  },
  {
    id: "sub",
    title: "Take-Away Trail",
    emoji: "➖",
    tint: "from-sky-400 to-indigo-500",
    blurb: "How many are left?",
    minGrade: 1,
    generate: (g, n = 10, o) => factQuestions(g, n, ["-"], o),
  },
  {
    id: "bonds",
    title: "Number Bonds",
    emoji: "🔗",
    tint: "from-amber-400 to-orange-500",
    blurb: "Find the missing part",
    minGrade: 0,
    maxGrade: 4,
    generate: (g, n = 10, o) => {
      const target = g === 0 ? 5 : g === 1 ? 10 : g === 2 ? 20 : 100;
      const parts = target === 100 ? distinctPicks(1, 9, n, "none").map((x) => x * 10) : distinctPicks(1, target - 1, n, o?.zero);
      return parts.map((a) => {
        return {
          operand1: a,
          operand2: target,
          operation: "bond",
          prompt: `${a} + ? = ${target}`,
          result: target - a,
        };
      });
    },
  },
  {
    id: "doubles",
    title: "Doubles",
    emoji: "🪞",
    tint: "from-pink-400 to-rose-500",
    blurb: "Same number twice",
    minGrade: 0,
    maxGrade: 3,
    generate: (g, n = 10) => {
      const max = Math.max(5, Math.floor(levelFor(g).addMax / 2));
      return distinctPicks(1, max, n, "none").map((a) => {
        return { operand1: a, operand2: a, operation: "+", result: a * 2 };
      });
    },
  },
  {
    id: "hops",
    title: "Number Line Hops",
    emoji: "🐸",
    tint: "from-lime-400 to-green-600",
    blurb: "Hop along the line",
    minGrade: 0,
    maxGrade: 3,
    generate: (g, n = 10) => numberLineQuestions(g, n),
  },
  {
    id: "mul",
    title: "Times Tables",
    emoji: "✖️",
    tint: "from-violet-400 to-purple-600",
    blurb: "Groups of numbers",
    minGrade: 2,
    generate: (g, n = 10, o) => factQuestions(g, n, ["×"], o),
  },
  {
    id: "div",
    title: "Sharing Station",
    emoji: "➗",
    tint: "from-cyan-400 to-blue-600",
    blurb: "Share things equally",
    minGrade: 3,
    generate: (g, n = 10, o) => factQuestions(g, n, ["÷"], o),
  },
  {
    id: "mixed",
    title: "Mix-It-Up",
    emoji: "🎲",
    tint: "from-fuchsia-400 to-pink-600",
    blurb: "A bit of everything",
    minGrade: 1,
    generate: (g, n = 12, o) => factQuestions(g, n, undefined, o),
  },
];

export const presetsForGrade = (grade: number) =>
  TEST_PRESETS.filter(
    (p) => grade >= p.minGrade && (p.maxGrade === undefined || grade <= p.maxGrade)
  );

export const getPreset = (id?: string) => TEST_PRESETS.find((p) => p.id === id);
