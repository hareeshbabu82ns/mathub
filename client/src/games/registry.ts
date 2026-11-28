/**
 * Mini-game registry.
 *
 * Adding a game:
 *   1. Create `games/list/MyGame.tsx` exporting a default component that
 *      takes `GameProps` ({ grade, onFinish }).
 *   2. Add an entry below. That's it — it shows up on Home and Games,
 *      gets the intro / countdown / results screens and best-score tracking.
 */
import { lazy } from "react";
import type { GameDefinition } from "./types";

export const GAMES: GameDefinition[] = [
  // ⚡ Speed math
  {
    id: "number-pop",
    title: "Number Pop",
    emoji: "🎈",
    tagline: "Pop the right answer!",
    howTo: "Solve the sum and pop the balloon with the right answer. Be quick!",
    category: "speed",
    tint: "from-pink-400 to-rose-500",
    scoreLabel: "points",
    component: lazy(() => import("./list/NumberPop")),
  },
  {
    id: "make-ten",
    title: "Make Ten",
    emoji: "🔟",
    tagline: "Find pairs that make the target",
    howTo: "Tap two tiles that add up to the target number.",
    category: "speed",
    tint: "from-amber-400 to-orange-500",
    scoreLabel: "pairs",
    component: lazy(() => import("./list/MakeTen")),
  },
  {
    id: "bigger-smaller",
    title: "Big or Small",
    emoji: "🐊",
    tagline: "Which one is bigger?",
    howTo: "The hungry croc eats the bigger number. Tap the bigger side!",
    category: "speed",
    tint: "from-lime-400 to-emerald-500",
    scoreLabel: "points",
    component: lazy(() => import("./list/BiggerSmaller")),
  },
  // 🧠 Memory
  {
    id: "memory-match",
    title: "Memory Match",
    emoji: "🃏",
    tagline: "Match sums with answers",
    howTo: "Flip two cards. Match each sum with its answer. Use as few moves as you can!",
    category: "mind",
    tint: "from-violet-400 to-purple-600",
    scoreLabel: "moves",
    lowerIsBetter: true,
    component: lazy(() => import("./list/MemoryMatch")),
  },
  {
    id: "pattern-recall",
    title: "Copy Cat",
    emoji: "🐱",
    tagline: "Remember the pattern",
    howTo: "Watch the buttons light up, then tap them in the same order. It gets longer each time!",
    category: "mind",
    tint: "from-sky-400 to-indigo-500",
    scoreLabel: "in a row",
    component: lazy(() => import("./list/PatternRecall")),
  },
  // 🧩 Puzzles
  {
    id: "mini-sudoku",
    title: "Mini Sudoku",
    emoji: "🟦",
    tagline: "4×4 number puzzle",
    howTo: "Fill every row, column and box with 1, 2, 3 and 4 — no repeats!",
    category: "logic",
    tint: "from-cyan-400 to-blue-600",
    scoreLabel: "mistakes",
    lowerIsBetter: true,
    component: lazy(() => import("./list/MiniSudoku")),
  },
  {
    id: "slide-puzzle",
    title: "Slide Puzzle",
    emoji: "🧱",
    tagline: "Put the numbers in order",
    howTo: "Slide tiles into the empty space until they go 1 to 8 in order.",
    category: "logic",
    tint: "from-teal-400 to-cyan-600",
    scoreLabel: "moves",
    lowerIsBetter: true,
    component: lazy(() => import("./list/SlidePuzzle")),
  },
  {
    id: "sudoku",
    title: "Classic Sudoku",
    emoji: "🧠",
    tagline: "The big 9×9 puzzle",
    howTo: "For puzzle pros! Save your game and come back later.",
    category: "logic",
    tint: "from-slate-500 to-slate-700",
    minGrade: 3,
    scoreLabel: "",
    href: "/sudoku",
  },
  // 🔢 Number sense
  {
    id: "count-it",
    title: "Count It",
    emoji: "🍎",
    tagline: "How many can you see?",
    howTo: "Count the things on the screen and tap the right number.",
    category: "sense",
    tint: "from-red-400 to-orange-500",
    maxGrade: 3,
    scoreLabel: "right",
    component: lazy(() => import("./list/CountIt")),
  },
  {
    id: "frog-jump",
    title: "Frog Jump",
    emoji: "🐸",
    tagline: "Where did the frog land?",
    howTo: "Look at the number line. Which number is the frog sitting on?",
    category: "sense",
    tint: "from-green-400 to-emerald-600",
    scoreLabel: "right",
    component: lazy(() => import("./list/FrogJump")),
  },
  {
    id: "missing-number",
    title: "Missing Number",
    emoji: "🔍",
    tagline: "Find the gap in the pattern",
    howTo: "The numbers follow a pattern. Which number is hiding?",
    category: "sense",
    tint: "from-fuchsia-400 to-pink-600",
    scoreLabel: "right",
    component: lazy(() => import("./list/MissingNumber")),
  },
];

export const getGame = (id?: string) => GAMES.find((g) => g.id === id);

export const gamesForGrade = (grade: number) =>
  GAMES.filter(
    (g) => grade >= (g.minGrade ?? 0) && grade <= (g.maxGrade ?? 8)
  );
