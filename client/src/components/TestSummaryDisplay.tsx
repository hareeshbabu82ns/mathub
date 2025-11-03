import type { Question, TestSummary } from "../types";
import { formatTime, checkAnswer } from "../lib/arithmetic";

interface TestSummaryDisplayProps {
  questions: Question[];
  answers: string[];
  summary: TestSummary;
}

export function TestSummaryDisplay({
  questions,
  answers,
  summary,
}: TestSummaryDisplayProps) {
  const scorePercentage = Math.round(
    (summary.correctAnswers / summary.totalQuestions) * 100
  );

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="bg-card border rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-4">Test Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground">Score</div>
            <div className="text-3xl font-bold text-primary">
              {scorePercentage}%
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground">Correct</div>
            <div className="text-3xl font-bold text-green-600">
              {summary.correctAnswers}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground">Wrong</div>
            <div className="text-3xl font-bold text-red-600">
              {summary.wrongAnswers}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-sm text-muted-foreground">Time</div>
            <div className="text-3xl font-bold">
              {formatTime(summary.totalTime)}
            </div>
          </div>
        </div>
        {summary.skippedAnswers > 0 && (
          <div className="mt-4 text-sm text-muted-foreground">
            Skipped: {summary.skippedAnswers}
          </div>
        )}
        <div className="mt-4 text-sm text-muted-foreground">
          Average time per question: {summary.averageTimePerQuestion}s
        </div>
      </div>

      {/* Question by Question Review */}
      <div>
        <h3 className="text-xl font-semibold mb-4">Question Review</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {questions.map((question, index) => {
            const answer = answers[index] || "";
            const isCorrect = checkAnswer(question, answer);
            const isEmpty = answer.trim() === "";

            return (
              <div
                key={index}
                className={`bg-card border-2 rounded-lg p-4 ${
                  isEmpty
                    ? "border-muted"
                    : isCorrect
                    ? "border-green-500"
                    : "border-red-500"
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="text-sm font-semibold text-muted-foreground">
                    Question {index + 1}
                  </div>
                  <div
                    className={`px-2 py-1 text-xs font-semibold rounded ${
                      isEmpty
                        ? "bg-muted text-muted-foreground"
                        : isCorrect
                        ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                        : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                    }`}
                  >
                    {isEmpty ? "Skipped" : isCorrect ? "Correct" : "Wrong"}
                  </div>
                </div>

                <div className="flex items-center justify-end space-x-2 mb-2">
                  <div className="text-3xl font-bold">{question.operand1}</div>
                  <div className="text-2xl text-muted-foreground">
                    {question.operation}
                  </div>
                  <div className="text-3xl font-bold">{question.operand2}</div>
                </div>

                <div className="border-t pt-2 mt-2">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Your answer:
                    </div>
                    <div
                      className={`text-xl font-semibold ${
                        isEmpty
                          ? "text-muted-foreground italic"
                          : isCorrect
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {isEmpty ? "No answer" : answer}
                    </div>
                  </div>
                  {!isEmpty && !isCorrect && (
                    <div className="flex items-center justify-between mt-1">
                      <div className="text-sm text-muted-foreground">
                        Correct answer:
                      </div>
                      <div className="text-xl font-semibold text-green-600">
                        {question.result}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
