import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import type { Question, TestSettings } from "../types";
import { QuestionProgress } from "./QuestionProgress";
import { QuestionDisplay } from "./QuestionDisplay";
import { AnswerInput } from "./AnswerInput";
import { useCountdownTimer } from "../hooks/useCountdownTimer";
import { generateArithmeticQuestions } from "../lib/arithmetic";

interface ArithmeticTestExecuteProps {
  settings: TestSettings;
  onComplete: (
    questions: Question[],
    answers: string[],
    timeElapsed: number
  ) => void;
}

export function ArithmeticTestExecute({
  settings,
  onComplete,
}: ArithmeticTestExecuteProps) {
  const [questions] = useState<Question[]>(() =>
    generateArithmeticQuestions({
      totalQuestions: settings.totalQuestions,
      maxDigits: settings.maxDigits,
      minNumber: settings.minNumber,
      maxNumber: settings.maxNumber,
      minSum: settings.minSum,
      maxSum: settings.maxSum,
      nonNegative: settings.nonNegative,
      nonReminder: settings.nonReminder,
      includingOperations: settings.includingOperations,
    })
  );

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(
    new Array(questions.length).fill("")
  );
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [startTime] = useState(Date.now());
  const [testDone, setTestDone] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  // Overall test timer
  const totalTimeLimit = settings.timeLimit ? settings.timeLimit * 60 : 0;
  const totalTimer = useCountdownTimer({
    initialSeconds: totalTimeLimit || 999999,
    onComplete: () => handleTestComplete(),
    autoStart: totalTimeLimit > 0,
  });

  // Per-question timer
  const questionTimeLimit = settings.timeLimitPerQuestion || 0;
  const questionTimer = useCountdownTimer({
    initialSeconds: questionTimeLimit || 999999,
    onComplete: () => handleNextQuestion(),
    autoStart: questionTimeLimit > 0,
  });

  // Auto-focus input when question changes
  useEffect(() => {
    if (!testDone) {
      inputRef.current?.focus();
    }
  }, [currentQuestionIndex, testDone]);

  const handleAnswerChange = (value: string) => {
    setCurrentAnswer(value);
  };

  const handleNextQuestion = () => {
    if (testDone) return;

    // Save current answer
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = currentAnswer;
    setAnswers(newAnswers);

    // Move to next question or complete test
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setCurrentAnswer(newAnswers[currentQuestionIndex + 1] || "");

      // Reset per-question timer
      if (questionTimeLimit > 0) {
        questionTimer.reset();
      }
    } else {
      handleTestComplete();
    }
  };

  const handleTestComplete = () => {
    if (testDone) return;

    setTestDone(true);

    // Save final answer
    const finalAnswers = [...answers];
    finalAnswers[currentQuestionIndex] = currentAnswer;

    const timeElapsed = Math.floor((Date.now() - startTime) / 1000);
    onComplete(questions, finalAnswers, timeElapsed);
  };

  const currentQuestion = questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === questions.length - 1;

  return (
    <div className="space-y-6">
      {/* Header with back link */}
      <div className="flex items-center justify-between">
        <Link
          to="/arithmetic"
          className="text-primary hover:underline flex items-center gap-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
          </svg>
          Back to Settings
        </Link>
        {testDone && (
          <div className="text-sm font-semibold text-muted-foreground">
            Test Complete!
          </div>
        )}
      </div>

      {/* Progress */}
      <QuestionProgress
        currentQuestion={currentQuestionIndex + 1}
        totalQuestions={questions.length}
        timeLeft={totalTimeLimit > 0 ? totalTimer.timeLeft : undefined}
        timeLimit={totalTimeLimit > 0 ? totalTimeLimit : undefined}
      />

      {/* Question */}
      <QuestionDisplay
        question={currentQuestion}
        questionNumber={currentQuestionIndex + 1}
      />

      {/* Answer Input */}
      <AnswerInput
        value={currentAnswer}
        onChange={handleAnswerChange}
        onSubmit={handleNextQuestion}
        disabled={testDone}
        autoFocus={!testDone}
      />

      {/* Per-Question Timer (if enabled) */}
      {questionTimeLimit > 0 && !testDone && (
        <div className="bg-card border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              Time for this question:
            </div>
            <div
              className={`text-xl font-bold ${
                questionTimer.timeLeft < 10 ? "text-destructive" : ""
              }`}
            >
              {questionTimer.timeLeft}s
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {!testDone && (
          <>
            <button
              onClick={handleNextQuestion}
              className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-semibold"
            >
              {isLastQuestion ? "Finish Test" : "Next Question"}
            </button>
            <button
              onClick={handleTestComplete}
              className="px-6 py-3 border border-input rounded-md hover:bg-accent transition-colors font-medium"
            >
              End Test Early
            </button>
          </>
        )}
      </div>

      {/* Question Navigation - only show when per-question timer is NOT enabled */}
      {!testDone && questions.length > 1 && questionTimeLimit === 0 && (
        <div className="bg-card border rounded-lg p-4">
          <div className="text-sm font-medium mb-3">Quick Navigation</div>
          <div className="flex flex-wrap gap-2">
            {questions.map((_, index) => {
              const hasAnswer = answers[index]?.trim() !== "";
              const isCurrent = index === currentQuestionIndex;
              return (
                <button
                  key={index}
                  onClick={() => {
                    if (!testDone) {
                      // Save current answer before switching
                      const newAnswers = [...answers];
                      newAnswers[currentQuestionIndex] = currentAnswer;
                      setAnswers(newAnswers);

                      setCurrentQuestionIndex(index);
                      setCurrentAnswer(newAnswers[index] || "");

                      if (questionTimeLimit > 0) {
                        questionTimer.reset();
                      }
                    }
                  }}
                  className={`w-10 h-10 rounded-md font-semibold transition-colors ${
                    isCurrent
                      ? "bg-primary text-primary-foreground"
                      : hasAnswer
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 hover:bg-green-200 dark:hover:bg-green-800"
                      : "bg-muted text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
