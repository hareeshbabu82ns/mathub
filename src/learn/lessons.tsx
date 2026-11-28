/**
 * Learn lessons: a few short "look and listen" steps that teach one idea,
 * then a handful of practice questions.
 *
 * Adding a lesson: append to LESSONS with steps (text + a picture) and a
 * `practice(grade)` that returns questions. Choice questions place the
 * right answer in a different spot each time (see answerSlots).
 */
import type { ReactNode } from "react";
import { NumberLine, type NumberLineProps } from "../components/learn/NumberLine";
import { Blocks, BondDiagram, DotGroup } from "../components/learn/Visuals";
import { answerSlots, placeChoices } from "../lib/generator";
import { shuffle } from "../lib/kid";

export interface LessonStep {
  /** Read aloud and shown under the picture */
  say: string;
  visual: ReactNode;
}

export type PracticeQuestion =
  | { kind: "choice"; prompt: string; visual?: ReactNode; answer: string; choices: string[] }
  /** Tap the right number on a number line */
  | { kind: "line"; prompt: string; line: Omit<NumberLineProps, "onPick" | "picked">; answer: number };

export interface Lesson {
  id: string;
  title: string;
  emoji: string;
  tint: string;
  blurb: string;
  minGrade: number;
  maxGrade?: number;
  steps: (grade: number) => LessonStep[];
  practice: (grade: number) => PracticeQuestion[];
}

const r = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

/** `n` different values from make(), up to a few retries each. */
function distinct<T>(n: number, make: (i: number) => T, key: (t: T) => string): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (let guard = 0; out.length < n && guard < n * 50; guard++) {
    const t = make(out.length);
    const k = key(t);
    if (seen.has(k) && guard < n * 40) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}

/** Choice questions with the right answer spread over every position. */
function withChoices(items: { prompt: string; visual?: ReactNode; answer: number; max?: number }[], n = 4): PracticeQuestion[] {
  const slots = answerSlots(items.length, n);
  return items.map((it, i) => ({ kind: "choice", prompt: it.prompt, visual: it.visual, answer: String(it.answer), choices: placeChoices(it.answer, n, slots[i], it.max) }));
}

const lineMax = (g: number) => (g <= 0 ? 10 : 20);

export const LESSONS: Lesson[] = [
  {
    id: "number-line",
    title: "Meet the Number Line",
    emoji: "📏",
    tint: "from-sky-400 to-indigo-500",
    blurb: "Numbers in a row",
    minGrade: 0,
    maxGrade: 2,
    steps: (g) => [
      { say: "This is a number line. The numbers stand in order, like kids in a line.", visual: <NumberLine min={0} max={10} /> },
      { say: "Small numbers live on the left. Big numbers live on the right.", visual: <NumberLine min={0} max={10} marks={[1, 9]} /> },
      { say: "Every step to the right is one more. 4, then 5, then 6!", visual: <NumberLine min={0} max={10} start={4} jumps={[1, 1]} /> },
      { say: `The line keeps going! Here it goes all the way to ${lineMax(g)}.`, visual: <NumberLine min={0} max={lineMax(g)} /> },
    ],
    practice: (g) => {
      const max = lineMax(g);
      return distinct(6, () => r(1, max), String).map((n) => ({ kind: "line", prompt: `Tap ${n} on the number line`, line: { min: 0, max }, answer: n }));
    },
  },
  {
    id: "counting-on",
    title: "Counting On",
    emoji: "➡️",
    tint: "from-emerald-400 to-teal-500",
    blurb: "Adding is hopping right",
    minGrade: 0,
    maxGrade: 2,
    steps: () => [
      { say: "To add, start at the first number. Here the frog starts on 3.", visual: <NumberLine min={0} max={10} start={3} /> },
      { say: "3 plus 4 means hop 4 times to the right. 1, 2, 3, 4!", visual: <NumberLine min={0} max={10} start={3} jumps={[1, 1, 1, 1]} /> },
      { say: "The frog lands on 7. So 3 plus 4 is 7.", visual: <NumberLine min={0} max={10} start={3} jumps={[4]} marks={[7]} /> },
      { say: "Tip: start with the bigger number. It means fewer hops!", visual: <NumberLine min={0} max={10} start={6} jumps={[2]} /> },
    ],
    practice: (g) => {
      const max = lineMax(g);
      const items = distinct(
        6,
        () => {
          const a = r(1, max - 2);
          const b = r(1, Math.min(g <= 0 ? 4 : 9, max - a));
          return { a, b };
        },
        (x) => `${x.a}+${x.b}`
      );
      return withChoices(
        items.map(({ a, b }) => ({
          prompt: `${a} + ${b} = ?`,
          visual: <NumberLine min={0} max={max} start={a} jumps={Array(b).fill(1)} hideEnd />,
          answer: a + b,
          max,
        }))
      );
    },
  },
  {
    id: "counting-back",
    title: "Counting Back",
    emoji: "⬅️",
    tint: "from-orange-400 to-rose-500",
    blurb: "Taking away is hopping left",
    minGrade: 1,
    maxGrade: 3,
    steps: () => [
      { say: "To take away, start at the first number and hop to the left.", visual: <NumberLine min={0} max={10} start={8} /> },
      { say: "8 take away 3: hop back 3 times. 7, 6, 5.", visual: <NumberLine min={0} max={10} start={8} jumps={[-1, -1, -1]} /> },
      { say: "The frog lands on 5. So 8 minus 3 is 5.", visual: <NumberLine min={0} max={10} start={8} jumps={[-3]} marks={[5]} /> },
      { say: "Taking away zero means no hops at all — you stay where you are!", visual: <NumberLine min={0} max={10} start={6} /> },
    ],
    practice: (g) => {
      const max = g <= 1 ? 10 : 20;
      const items = distinct(
        6,
        () => {
          const a = r(3, max);
          const b = r(1, Math.min(9, a - 1));
          return { a, b };
        },
        (x) => `${x.a}-${x.b}`
      );
      return withChoices(
        items.map(({ a, b }) => ({
          prompt: `${a} − ${b} = ?`,
          visual: <NumberLine min={0} max={max} start={a} jumps={Array(b).fill(-1)} hideEnd />,
          answer: a - b,
          max,
        }))
      );
    },
  },
  {
    id: "more-less",
    title: "More, Less, Equal",
    emoji: "🐊",
    tint: "from-lime-400 to-green-600",
    blurb: "Compare numbers",
    minGrade: 0,
    maxGrade: 2,
    steps: () => [
      { say: "Which group has more? Count the dots: 6 and 3. 6 is more!", visual: <div className="flex justify-center gap-6"><DotGroup n={6} /><DotGroup n={3} tone="b" /></div> },
      { say: "On the number line, the number further right is bigger. 6 is right of 3.", visual: <NumberLine min={0} max={10} marks={[3, 6]} /> },
      { say: "The hungry croc always eats the bigger number: 6 > 3 means 6 is more than 3.", visual: <div className="text-center text-6xl font-bold">6 &gt; 3</div> },
      { say: "3 < 6 means 3 is less than 6. When they're the same, we use equals: 4 = 4.", visual: <div className="flex justify-center gap-6 text-5xl font-bold"><span>3 &lt; 6</span><span>4 = 4</span></div> },
    ],
    practice: (g) => {
      const max = g <= 0 ? 10 : 20;
      const pairs = distinct(6, (i) => {
        const a = r(1, max);
        const b = i === 2 ? a : r(1, max);
        return { a, b };
      }, (x) => `${x.a},${x.b}`);
      return shuffle(
        pairs.map(({ a, b }, i): PracticeQuestion =>
          i % 2 === 0 || a === b
            ? { kind: "choice", prompt: `${a}  ○  ${b}`, visual: <div className="flex justify-center gap-6"><DotGroup n={a} /><DotGroup n={b} tone="b" /></div>, answer: a > b ? ">" : a < b ? "<" : "=", choices: ["<", "=", ">"] }
            : { kind: "choice", prompt: `Which is more: ${a} or ${b}?`, answer: String(Math.max(a, b)), choices: shuffle([String(a), String(b)]) }
        )
      );
    },
  },
  {
    id: "place-value",
    title: "Tens and Ones",
    emoji: "🧱",
    tint: "from-amber-400 to-orange-500",
    blurb: "What each digit means",
    minGrade: 1,
    maxGrade: 4,
    steps: () => [
      { say: "Ten little ones snap together to make one ten.", visual: <Blocks tens={1} ones={0} /> },
      { say: "This is 23: two tens and three ones.", visual: <Blocks tens={2} ones={3} /> },
      { say: "In 23, the 2 tells the tens and the 3 tells the ones.", visual: <div className="text-center text-6xl font-bold"><span className="text-amber-500">2</span><span className="text-sky-500">3</span></div> },
      { say: "Zero ones means no loose blocks. 40 is just four tens!", visual: <Blocks tens={4} ones={0} /> },
    ],
    practice: (g) => {
      const max = g <= 1 ? 50 : 99;
      const nums = distinct(6, () => r(11, max), String);
      return withChoices(
        nums.map((n, i) => {
          const t = Math.floor(n / 10), o = n % 10;
          if (i % 3 === 1) return { prompt: `How many tens in ${n}?`, answer: t, max: 9 };
          if (i % 3 === 2) return { prompt: `How many ones in ${n}?`, answer: o, max: 9 };
          return { prompt: "What number is this?", visual: <Blocks tens={t} ones={o} />, answer: n };
        })
      );
    },
  },
  {
    id: "skip-counting",
    title: "Skip Counting",
    emoji: "🦘",
    tint: "from-violet-400 to-purple-600",
    blurb: "Count by 2s, 5s and 10s",
    minGrade: 1,
    maxGrade: 4,
    steps: () => [
      { say: "Skip counting means big jumps. Counting by 2s: 2, 4, 6, 8, 10!", visual: <NumberLine min={0} max={10} start={0} jumps={[2, 2, 2, 2, 2]} /> },
      { say: "Counting by 5s: 5, 10, 15, 20.", visual: <NumberLine min={0} max={20} start={0} jumps={[5, 5, 5, 5]} /> },
      { say: "Counting by 10s: 10, 20, 30, 40, 50. Super fast!", visual: <NumberLine min={0} max={50} start={0} jumps={[10, 10, 10, 10, 10]} /> },
    ],
    practice: (g) => {
      const steps = g <= 1 ? [2, 5, 10] : [2, 3, 5, 10];
      const items = distinct(6, () => {
        const s = steps[r(0, steps.length - 1)];
        const start = s * r(0, 4);
        return { s, start };
      }, (x) => `${x.s}:${x.start}`);
      return withChoices(
        items.map(({ s, start }) => {
          const seq = [0, 1, 2].map((k) => start + s * k);
          return { prompt: `${seq.join(", ")}, ?`, answer: start + s * 3 };
        })
      );
    },
  },
  {
    id: "number-bonds",
    title: "Number Bonds",
    emoji: "🔗",
    tint: "from-pink-400 to-rose-500",
    blurb: "Two parts make a whole",
    minGrade: 0,
    maxGrade: 2,
    steps: () => [
      { say: "A number bond shows two parts that make a whole. 2 and 3 make 5.", visual: <BondDiagram whole={5} a={2} b={3} /> },
      { say: "Here are the dots: 2 dots and 3 dots together make 5 dots.", visual: <div className="flex justify-center gap-6"><DotGroup n={2} /><DotGroup n={3} tone="b" /></div> },
      { say: "If you know the whole and one part, you can find the missing part. 4 and what make 10?", visual: <BondDiagram whole={10} a={4} b={null} /> },
      { say: "4 and 6 make 10. Bonds to 10 are super useful!", visual: <BondDiagram whole={10} a={4} b={6} /> },
    ],
    practice: (g) => {
      const whole = g <= 0 ? 5 : 10;
      const parts = distinct(6, () => r(1, whole - 1), String);
      return withChoices(parts.map((a) => ({ prompt: `${a} and ? make ${whole}`, visual: <BondDiagram whole={whole} a={a} b={null} />, answer: whole - a, max: whole })), 3);
    },
  },
];

export const lessonsForGrade = (grade: number) => LESSONS.filter((l) => grade >= l.minGrade && (l.maxGrade === undefined || grade <= l.maxGrade));
export const getLesson = (id?: string) => LESSONS.find((l) => l.id === id);
