import type { Question } from "../types";

// Operation types
export const ARITHMETIC_ADDITION = "ADD";
export const ARITHMETIC_SUBTRACTION = "SUB";
export const ARITHMETIC_MULTIPLICATION = "MUL";
export const ARITHMETIC_DIVISION = "DIV";

export type ArithmeticOperation =
  | typeof ARITHMETIC_ADDITION
  | typeof ARITHMETIC_SUBTRACTION
  | typeof ARITHMETIC_MULTIPLICATION
  | typeof ARITHMETIC_DIVISION;

export const ARITHMETIC_OPERATIONS_DEFAULT = [
  ARITHMETIC_ADDITION,
  ARITHMETIC_SUBTRACTION,
] as const;

export const ARITHMETIC_OPERATIONS_ALL = [
  ARITHMETIC_ADDITION,
  ARITHMETIC_SUBTRACTION,
  ARITHMETIC_MULTIPLICATION,
  ARITHMETIC_DIVISION,
] as const;

// Operation configuration
export const ARITHMETIC_OPERATION_CONFIG = {
  [ARITHMETIC_ADDITION]: {
    symbol: "+",
    label: "Addition",
    calculate: (a: number, b: number) => a + b,
  },
  [ARITHMETIC_SUBTRACTION]: {
    symbol: "-",
    label: "Subtraction",
    calculate: (a: number, b: number) => a - b,
  },
  [ARITHMETIC_MULTIPLICATION]: {
    symbol: "×",
    label: "Multiplication",
    calculate: (a: number, b: number) => a * b,
  },
  [ARITHMETIC_DIVISION]: {
    symbol: "÷",
    label: "Division",
    calculate: (a: number, b: number) => a / b,
  },
} as const;

const MAX_RANDOM_RETRIES = 5;

/**
 * Generate a random number within a range
 */
const genRandomInRange = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Generate a random non-zero number up to maxNum
 */
const genNonNearZeroRandom = (maxNum: number, minNum: number = 2): number => {
  let rand = genRandomInRange(minNum, maxNum);
  let retries = 0;
  while ((rand === 0 || rand === 1) && retries < MAX_RANDOM_RETRIES) {
    rand = genRandomInRange(minNum, maxNum);
    retries++;
  }
  return rand;
};

/**
 * Generate a random operand that's not in prevOperands
 */
const genRandomOperand = ({
  prevOperands = [],
  minNum,
  maxNum,
}: {
  prevOperands?: number[];
  minNum: number;
  maxNum: number;
}): number => {
  let rand = genNonNearZeroRandom(maxNum, minNum);
  let i = 0;
  while (i < MAX_RANDOM_RETRIES && prevOperands.includes(rand)) {
    rand = genNonNearZeroRandom(maxNum, minNum);
    i = i + 1;
  }
  return rand;
};

export interface GenerateQuestionsOptions {
  totalQuestions: number;
  maxDigits?: number;
  minNumber?: number;
  maxNumber?: number;
  minSum?: number;
  maxSum?: number;
  nonNegative?: boolean;
  nonReminder?: boolean;
  includingOperations?: string[];
}

/**
 * Generate arithmetic questions based on settings
 */
export const generateArithmeticQuestions = ({
  totalQuestions = 10,
  maxDigits,
  minNumber,
  maxNumber,
  minSum,
  maxSum,
  nonNegative = true,
  nonReminder = true,
  includingOperations = [...ARITHMETIC_OPERATIONS_DEFAULT],
}: GenerateQuestionsOptions): Question[] => {
  const questions: Question[] = [];

  // Determine operand limits
  let operandMin: number;
  let operandMax: number;

  if (maxNumber !== undefined) {
    // When maxNumber is set, use it and calculate appropriate min
    operandMax = maxNumber;
    if (minNumber !== undefined) {
      operandMin = minNumber;
    } else {
      // Auto-calculate min: use 0 or calculate based on maxNumber's magnitude
      if (maxNumber <= 10) {
        operandMin = 0;
      } else if (maxNumber <= 100) {
        operandMin = Math.floor(maxNumber / 10);
      } else {
        // For larger numbers, use 1/10th of maxNumber as minimum
        operandMin = Math.floor(maxNumber / 10);
      }
    }
  } else if (maxDigits !== undefined) {
    operandMin = maxDigits === 1 ? 1 : Math.pow(10, maxDigits - 1);
    operandMax = Math.pow(10, maxDigits) - 1;
  } else {
    // Default to 2-digit numbers
    operandMin = 10;
    operandMax = 99;
  }

  const op1: number[] = [];
  const op2: number[] = [];

  for (let i = 0; i < totalQuestions; i++) {
    const operation =
      includingOperations[
        Math.floor(Math.random() * includingOperations.length)
      ];
    let rand1 = genRandomOperand({
      prevOperands: op1,
      minNum: operandMin,
      maxNum: operandMax,
    });
    let rand2 = genRandomOperand({
      prevOperands: [...op2, rand1],
      minNum: operandMin,
      maxNum: operandMax,
    });
    let retries = 0;

    // Apply constraints based on operation
    switch (operation) {
      case ARITHMETIC_SUBTRACTION:
        if (nonNegative && rand2 > rand1) {
          // Switch operands to ensure positive result
          const temp = rand1;
          rand1 = rand2;
          rand2 = temp;
        }
        break;
      case ARITHMETIC_DIVISION:
        if (nonReminder && rand1 % rand2 !== 0) {
          // Ensure whole number result
          rand1 = rand2 * rand1;
        }
        break;
      default:
        break;
    }

    const config =
      ARITHMETIC_OPERATION_CONFIG[operation as ArithmeticOperation];
    let result = config.calculate(rand1, rand2);

    // Apply result constraints (min/max sum)
    while (retries < MAX_RANDOM_RETRIES) {
      if (minSum !== undefined && result < minSum) {
        // Regenerate operands
        rand1 = genRandomOperand({
          prevOperands: op1,
          minNum: operandMin,
          maxNum: operandMax,
        });
        rand2 = genRandomOperand({
          prevOperands: [...op2, rand1],
          minNum: operandMin,
          maxNum: operandMax,
        });

        if (
          operation === ARITHMETIC_SUBTRACTION &&
          nonNegative &&
          rand2 > rand1
        ) {
          const temp = rand1;
          rand1 = rand2;
          rand2 = temp;
        }
        if (
          operation === ARITHMETIC_DIVISION &&
          nonReminder &&
          rand1 % rand2 !== 0
        ) {
          rand1 = rand2 * rand1;
        }

        result = config.calculate(rand1, rand2);
        retries++;
      } else if (maxSum !== undefined && result > maxSum) {
        // Regenerate operands
        rand1 = genRandomOperand({
          prevOperands: op1,
          minNum: operandMin,
          maxNum: operandMax,
        });
        rand2 = genRandomOperand({
          prevOperands: [...op2, rand1],
          minNum: operandMin,
          maxNum: operandMax,
        });

        if (
          operation === ARITHMETIC_SUBTRACTION &&
          nonNegative &&
          rand2 > rand1
        ) {
          const temp = rand1;
          rand1 = rand2;
          rand2 = temp;
        }
        if (
          operation === ARITHMETIC_DIVISION &&
          nonReminder &&
          rand1 % rand2 !== 0
        ) {
          rand1 = rand2 * rand1;
        }

        result = config.calculate(rand1, rand2);
        retries++;
      } else {
        break;
      }
    }

    const question: Question = {
      operation: config.symbol,
      operand1: rand1,
      operand2: rand2,
      result,
    };

    questions.push(question);
    op1.push(rand1);
    op2.push(rand2);
  }

  return questions;
};

/**
 * Check if an answer is correct
 */
export const checkAnswer = (question: Question, answer: string): boolean => {
  const given = answer.trim();
  if (given === "") return false;
  if (typeof question.result === "number") {
    const numericAnswer = parseFloat(given);
    if (isNaN(numericAnswer)) return false;
    return Math.abs(numericAnswer - question.result) < 0.001; // Allow for floating point errors
  }
  const expected = question.result.trim().toLowerCase();
  const actual = given.toLowerCase();
  if (expected === actual) return true;
  const ne = parseFloat(expected);
  const na = parseFloat(actual);
  return !isNaN(ne) && !isNaN(na) && String(ne) === expected && Math.abs(ne - na) < 0.001;
};

/** Human-readable question text (works for generated and manual questions). */
export const questionText = (q: Question): string =>
  q.prompt ??
  `${q.operand1} ${q.operation === "-" ? "−" : q.operation} ${q.operand2}`;

/**
 * Format time in seconds to MM:SS format
 */
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}`;
};

/**
 * Calculate test summary statistics
 */
export const calculateSummary = (
  questions: Question[],
  answers: string[],
  totalTimeSeconds: number
) => {
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let skippedAnswers = 0;

  questions.forEach((question, index) => {
    const answer = answers[index] || "";
    if (answer.trim() === "") {
      skippedAnswers++;
    } else if (checkAnswer(question, answer)) {
      correctAnswers++;
    } else {
      wrongAnswers++;
    }
  });

  return {
    totalQuestions: questions.length,
    correctAnswers,
    wrongAnswers,
    skippedAnswers,
    totalTime: totalTimeSeconds,
    averageTimePerQuestion:
      questions.length > 0
        ? Math.round(totalTimeSeconds / questions.length)
        : 0,
  };
};
