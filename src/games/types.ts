import type { ComponentType, LazyExoticComponent } from "react";

export type GameCategory = "speed" | "mind" | "logic" | "sense";

export interface GameResult {
  /** Primary score (points, moves, longest sequence…) */
  score: number;
  /** 0–3 stars */
  stars: number;
  /** Optional extra line shown on the results card, e.g. "8 of 10 right" */
  detail?: string;
}

/** Props every game component receives from the GameShell. */
export interface GameProps {
  /** Kid's grade (0 = K). Use `levelFor(grade)` to scale difficulty. */
  grade: number;
  /** Call exactly once when the round is over. */
  onFinish: (result: GameResult) => void;
}

export interface GameDefinition {
  id: string;
  title: string;
  emoji: string;
  tagline: string;
  /** One or two short sentences a child can follow. */
  howTo: string;
  category: GameCategory;
  /** Tailwind gradient classes for the tile, e.g. "from-pink-400 to-rose-500" */
  tint: string;
  minGrade?: number;
  maxGrade?: number;
  /** Unit for the score, e.g. "points", "moves" */
  scoreLabel: string;
  /** Moves/mistakes style games where a smaller score is better */
  lowerIsBetter?: boolean;
  /** The game itself (lazy loaded). Omit when `href` is set. */
  component?: LazyExoticComponent<ComponentType<GameProps>>;
  /** Link to a standalone page instead of an embedded component */
  href?: string;
}
