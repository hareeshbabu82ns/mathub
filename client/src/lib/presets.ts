/**
 * Quick-test presets shown on the Tests screen.
 *
 * To add a new kind of generated test, append an entry here: give it an id,
 * a look (emoji/color), the grades it suits, and a `generate(grade)` function
 * that returns `Question[]`. The quiz runner, results screen and history all
 * work automatically.
 */
import type { Question } from "../types";
import { levelFor, makeFact, rand, type Op } from "./kid";

export interface TestPreset {
  id: string;
  title: string;
  emoji: string;
  /** Tailwind gradient classes for the card */
  tint: string;
  blurb: string;
  minGrade: number;
  maxGrade?: number;
  generate: (grade: number, count?: number) => Question[];
}

const factQuestions = (grade: number, count: number, ops?: Op[]): Question[] => {
  const seen = new Set<string>();
  const out: Question[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 20) {
    const f = makeFact(grade, ops);
    if (seen.has(f.text) && guard < count * 10) continue;
    seen.add(f.text);
    out.push({ operand1: f.a, operand2: f.b, operation: f.op, result: f.answer });
  }
  return out;
};

export const TEST_PRESETS: TestPreset[] = [
  {
    id: "add",
    title: "Adding Adventure",
    emoji: "➕",
    tint: "from-emerald-400 to-teal-500",
    blurb: "Put numbers together",
    minGrade: 0,
    generate: (g, n = 10) => factQuestions(g, n, ["+"]),
  },
  {
    id: "sub",
    title: "Take-Away Trail",
    emoji: "➖",
    tint: "from-sky-400 to-indigo-500",
    blurb: "How many are left?",
    minGrade: 1,
    generate: (g, n = 10) => factQuestions(g, n, ["-"]),
  },
  {
    id: "bonds",
    title: "Number Bonds",
    emoji: "🔗",
    tint: "from-amber-400 to-orange-500",
    blurb: "Find the missing part",
    minGrade: 0,
    maxGrade: 4,
    generate: (g, n = 10) => {
      const target = g === 0 ? 5 : g === 1 ? 10 : g === 2 ? 20 : 100;
      return Array.from({ length: n }, () => {
        const a = target === 100 ? rand(1, 9) * 10 : rand(0, target);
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
      return Array.from({ length: n }, () => {
        const a = rand(1, max);
        return { operand1: a, operand2: a, operation: "+", result: a * 2 };
      });
    },
  },
  {
    id: "mul",
    title: "Times Tables",
    emoji: "✖️",
    tint: "from-violet-400 to-purple-600",
    blurb: "Groups of numbers",
    minGrade: 2,
    generate: (g, n = 10) => factQuestions(g, n, ["×"]),
  },
  {
    id: "div",
    title: "Sharing Station",
    emoji: "➗",
    tint: "from-cyan-400 to-blue-600",
    blurb: "Share things equally",
    minGrade: 3,
    generate: (g, n = 10) => factQuestions(g, n, ["÷"]),
  },
  {
    id: "mixed",
    title: "Mix-It-Up",
    emoji: "🎲",
    tint: "from-fuchsia-400 to-pink-600",
    blurb: "A bit of everything",
    minGrade: 1,
    generate: (g, n = 12) => factQuestions(g, n),
  },
];

export const presetsForGrade = (grade: number) =>
  TEST_PRESETS.filter(
    (p) => grade >= p.minGrade && (p.maxGrade === undefined || grade <= p.maxGrade)
  );

export const getPreset = (id?: string) => TEST_PRESETS.find((p) => p.id === id);
