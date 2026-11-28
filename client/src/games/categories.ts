import type { GameCategory } from "./types";

export const CATEGORIES: Record<GameCategory, { label: string; emoji: string; blurb: string }> = {
  speed: { label: "Speed Math", emoji: "⚡", blurb: "Quick thinking with numbers" },
  mind: { label: "Memory", emoji: "🧠", blurb: "Train your brain" },
  logic: { label: "Puzzles", emoji: "🧩", blurb: "Think it through" },
  sense: { label: "Number Sense", emoji: "🔢", blurb: "Count, compare, find" },
};

export const CATEGORY_ORDER: GameCategory[] = ["speed", "mind", "logic", "sense"];
