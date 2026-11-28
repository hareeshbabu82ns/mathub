export interface Question {
  operand1: number;
  operand2: number;
  operation: string;
  /** Number for generated questions, text for manual (custom) questions */
  result: number | string;
  /** Free-form prompt used by manual (custom) questions */
  prompt?: string;
  /** Multiple-choice options for manual questions */
  choices?: string[];
  /** Picture shown with a manual question (served from /api/images/:id) */
  imageId?: string | null;
  /** Optional drawing shown above the question (e.g. a number line) */
  visual?: QuestionVisual;
}

export interface QuestionVisual {
  kind: "numberline";
  min: number;
  max: number;
  /** Where the hops start */
  start?: number;
  /** Signed hop sizes drawn as arcs */
  jumps?: number[];
  /** Don't label where the hops land (that's the answer) */
  hideEnd?: boolean;
  /** Extra numbers to circle */
  marks?: number[];
}

export interface Answer {
  value: string;
}

export interface TestSummary {
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedAnswers: number;
  totalTime: number;
  averageTimePerQuestion: number;
  /** Display name of the test (e.g. preset or manual test title) */
  title?: string;
}

export type TestType = "ARITHMETIC" | "ABACUS" | "SUDOKU" | "CUSTOM";

// Sudoku-specific types
export type SudokuDifficulty = "easy" | "medium" | "hard";

export interface SudokuCell {
  value: number; // 0 means empty
  isInitial: boolean; // true if cell was given in puzzle
  notes?: number[]; // for pencil marks/notes
}

export interface SudokuGrid {
  cells: SudokuCell[][];
}

export interface SudokuPuzzle {
  puzzle: number[][]; // Initial puzzle state
  solution: number[][]; // Complete solution
  difficulty: SudokuDifficulty;
}

export interface SudokuSettings {
  difficulty: SudokuDifficulty;
  hintsAllowed: boolean;
  maxHints: number;
  showTimer: boolean;
  autoSave: boolean;
  autoSaveInterval: number; // in minutes
}

export interface SudokuGameState {
  puzzle: SudokuPuzzle;
  currentGrid: number[][];
  startTime: number;
  elapsedTime: number;
  hintsUsed: number;
  completed: boolean;
  paused: boolean;
}

export interface Test {
  id: string;
  type: TestType;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
  answers: Answer[];
  summary?: TestSummary;
  profileId?: string | null;
  assignmentId?: string | null;
  assignmentDate?: string | null;
}

export interface TestSettings {
  includingOperations?: string[];
  isNegativeAllowed?: boolean;
  maxCount?: number;
  maxDigits?: number;
  maxLengthOfDigits?: number;
  maxNumber?: number;
  maxRetries?: number;
  maxSum?: number;
  minCount?: number;
  minLengthOfDigits?: number;
  minNumber?: number;
  minSum?: number;
  nonNegative?: boolean;
  nonReminder?: boolean;
  timeLimit: number;
  timeLimitPerQuestion: number;
  totalQuestions: number;
}

export interface TestSetting {
  id: string;
  type: TestType;
  settings: TestSettings;
}

export interface CreateTestInput {
  type: TestType;
  profileId?: string;
  assignmentId?: string;
  assignmentDate?: string;
  questions: Question[];
  answers?: Answer[];
  summary?: TestSummary;
}

export interface UpdateTestInput {
  type?: TestType;
  questions?: Question[];
  answers?: Answer[];
  summary?: TestSummary;
}

// ---- Kids profiles ----
/** 0 = Kindergarten, 1..8 = grade */
export type Grade = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  color: string;
  grade: number;
  /** Writing settings (lane width, preferred script, ruling) */
  tracing?: { lane?: "wide" | "normal" | "narrow"; script?: WritingScript; ruling?: "2" | "4"; sets?: WritingScript[] } | null;
  /** Quiz settings grown-ups choose per kid */
  settings?: { quiz?: { count?: number; zero?: "none" | "few" | "any" } } | null;
  createdAt?: string;
  updatedAt?: string;
}

export type WritingScript = "en-upper" | "en-lower" | "te" | "hi" | "num";

export type ProfileInput = Pick<Profile, "name" | "avatar" | "color" | "grade"> & { tracing?: Profile["tracing"]; settings?: Profile["settings"] };

// ---- Manual (custom) tests written by grown-ups ----
export interface CustomQuestion {
  prompt: string;
  answer: string;
  choices?: string[];
  /** Pasted picture (see /api/images) */
  imageId?: string | null;
}

export interface CustomTest {
  id: string;
  title: string;
  emoji: string;
  description?: string | null;
  grade?: number | null;
  questions: CustomQuestion[];
  createdAt: string;
  updatedAt: string;
}

export type CustomTestInput = Omit<CustomTest, "id" | "createdAt" | "updatedAt">;

// ---- Tests assigned to kids by grown-ups ----
export interface Assignment {
  id: string;
  title: string;
  emoji: string;
  note?: string | null;
  source: "custom" | "generated";
  customTestId?: string | null;
  generator?: import("../lib/generator").GenConfig | null;
  profileIds: string[];
  startDate: string;
  dueDate?: string | null;
  repeatDays: number[];
  timeLimit: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AssignmentInput = Omit<Assignment, "id" | "createdAt" | "updatedAt" | "archived"> & { archived?: boolean };

/** One finished try at an assignment (for the grown-ups' list). */
export interface AssignmentResult {
  profileId: string | null;
  date: string | null;
  correct: number;
  total: number;
  createdAt: string;
}

/** An assignment as a kid sees it on a given day. */
export interface AssignmentTodo {
  assignment: Assignment;
  /** Day it counts for (today for repeating ones) */
  date: string;
  overdue: boolean;
  /** Questions count, when known */
  questionCount: number | null;
}
