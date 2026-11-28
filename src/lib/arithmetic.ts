import type { Question } from "../types";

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
