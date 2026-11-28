export interface Question {
  operand1: number;
  operand2: number;
  operation: string;
  result: number | string;
  /** Free-form prompt for manual (custom) questions */
  prompt?: string;
  choices?: string[];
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

export interface Test {
  id: string;
  type: "ARITHMETIC" | "ABACUS" | "SUDOKU" | "CUSTOM";
  createdAt: Date;
  profileId?: string | null;
  updatedAt: Date;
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
  minSum?: number;
  nonNegative?: boolean;
  nonReminder?: boolean;
  timeLimit: number;
  timeLimitPerQuestion: number;
  totalQuestions: number;
}

export interface TestSetting {
  id: string;
  type: "ARITHMETIC" | "ABACUS";
  settings: TestSettings;
}

export interface PushSubscriptionData {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface PushSubscription {
  id: string;
  endpoint: string;
  topic?: string;
  data: PushSubscriptionData;
}
