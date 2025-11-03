export interface Question {
  operand1: number;
  operand2: number;
  operation: string;
  result: number;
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
}

export type TestType = "ARITHMETIC" | "ABACUS";

export interface Test {
  id: string;
  type: TestType;
  createdAt: string;
  updatedAt: string;
  questions: Question[];
  answers: Answer[];
  summary?: TestSummary;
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
