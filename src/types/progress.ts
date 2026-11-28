/** Response of GET /api/progress — consumed by the grown-ups dashboard. */
export interface ProgressDay {
  /** YYYY-MM-DD in the viewer's local time */
  date: string;
  questions: number;
  correct: number;
  /** 0..100, null when no questions that day */
  accuracy: number | null;
  minutes: number;
  tests: number;
  games: number;
  /** letters traced + pages written */
  writing: number;
  /** average seconds per answered question, null when no tests */
  secPerQuestion: number | null;
}

export interface ProgressTotals {
  tests: number;
  questions: number;
  correct: number;
  accuracy: number | null;
  minutes: number;
  games: number;
  stars: number;
  activeDays: number;
}

export interface ProgressReport {
  profile: { id: string; name: string; avatar: string; color: string; grade: number };
  days: number;
  totals: ProgressTotals;
  /** Same metrics for the preceding window of equal length (for deltas) */
  previous: ProgressTotals;
  /** Consecutive active days ending today (or yesterday) */
  streak: number;
  daily: ProgressDay[];
  byOperation: { key: string; label: string; questions: number; correct: number; accuracy: number }[];
  byTest: { title: string; attempts: number; avgAccuracy: number; bestAccuracy: number; lastAt: string }[];
  games: { gameId: string; plays: number; best: number; avgStars: number; lastAt: string }[];
  missed: { text: string; misses: number; attempts: number }[];
  weekday: { day: string; minutes: number; sessions: number }[];
  recent: { id: string; title: string; type: string; at: string; correct: number; total: number }[];
  writing: WritingProgress;
}

export interface WritingProgress {
  traces: number;
  /** average share of ink inside the lane, 0..100 */
  accuracy: number | null;
  prevAccuracy: number | null;
  pages: number;
  lettersPractised: number;
  minutes: number;
  /** lowest-accuracy letters (≥ 2 tries) */
  tricky: { script: string; char: string; attempts: number; accuracy: number }[];
  /** most-practised letters */
  top: { script: string; char: string; attempts: number; accuracy: number; stars: number }[];
  recentPages: { id: string; date: string | null; imageId: string }[];
}
