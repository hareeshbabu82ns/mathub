import { Link } from "react-router-dom";
import type { Question } from "../types";
import { TestSummaryDisplay } from "./TestSummaryDisplay";
import { calculateSummary } from "../lib/arithmetic";
import { useCreateTest } from "../api/tests";
import { useEffect, useRef, useState } from "react";

interface ArithmeticTestSummaryProps {
  questions: Question[];
  answers: string[];
  timeElapsed: number;
  onRestart: () => void;
}

export function ArithmeticTestSummary({
  questions,
  answers,
  timeElapsed,
  onRestart,
}: ArithmeticTestSummaryProps) {
  const createTest = useCreateTest();
  const [saved, setSaved] = useState(false);
  const saveAttemptedRef = useRef(false);

  const summary = calculateSummary(questions, answers, timeElapsed);

  // Save test results to database on mount - only once
  useEffect(() => {
    // Use ref to prevent duplicate saves in React StrictMode
    if (saveAttemptedRef.current) {
      return;
    }

    saveAttemptedRef.current = true;

    const saveTest = async () => {
      console.log("📝 Attempting to save test results:", {
        questionCount: questions.length,
        answerCount: answers.length,
        summary,
      });
      try {
        const result = await createTest.mutateAsync({
          type: "ARITHMETIC",
          questions,
          answers: answers.map((value) => ({ value })),
          summary,
        });
        console.log("✅ Test results saved successfully:", result);
        setSaved(true);
      } catch (error) {
        console.error("❌ Failed to save test:", error);
      }
    };
    saveTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Test Results</h1>
        <div className="flex gap-3">
          <Link
            to="/arithmetic"
            className="px-4 py-2 border border-input rounded-md hover:bg-accent transition-colors font-medium"
          >
            New Settings
          </Link>
          <button
            onClick={onRestart}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-semibold"
          >
            Retry Same Settings
          </button>
          <Link
            to="/"
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/90 transition-colors font-semibold"
          >
            Dashboard
          </Link>
        </div>
      </div>

      {/* Save Status */}
      {createTest.isPending && (
        <div className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 p-3 rounded-lg text-sm">
          Saving results...
        </div>
      )}
      {createTest.isError && (
        <div className="bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 p-3 rounded-lg text-sm">
          Failed to save results. Your test is still complete, but won't appear
          in history.
        </div>
      )}
      {saved && (
        <div className="bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 p-3 rounded-lg text-sm">
          ✓ Results saved successfully!
        </div>
      )}

      {/* Performance Badge */}
      <div className="flex justify-center">
        {summary.correctAnswers === summary.totalQuestions && (
          <div className="inline-flex items-center gap-2 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 px-6 py-3 rounded-full font-bold text-lg">
            <span className="text-2xl">🏆</span>
            Perfect Score!
          </div>
        )}
        {summary.correctAnswers >= summary.totalQuestions * 0.8 &&
          summary.correctAnswers < summary.totalQuestions && (
            <div className="inline-flex items-center gap-2 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-6 py-3 rounded-full font-bold text-lg">
              <span className="text-2xl">⭐</span>
              Great Job!
            </div>
          )}
        {summary.correctAnswers >= summary.totalQuestions * 0.6 &&
          summary.correctAnswers < summary.totalQuestions * 0.8 && (
            <div className="inline-flex items-center gap-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-6 py-3 rounded-full font-bold text-lg">
              <span className="text-2xl">👍</span>
              Good Work!
            </div>
          )}
        {summary.correctAnswers < summary.totalQuestions * 0.6 && (
          <div className="inline-flex items-center gap-2 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 px-6 py-3 rounded-full font-bold text-lg">
            <span className="text-2xl">💪</span>
            Keep Practicing!
          </div>
        )}
      </div>

      {/* Summary Display */}
      <TestSummaryDisplay
        questions={questions}
        answers={answers}
        summary={summary}
      />
    </div>
  );
}
