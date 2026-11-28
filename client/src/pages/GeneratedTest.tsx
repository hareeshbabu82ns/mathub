import { useState } from "react";
import type { TestSettings } from "../types";
import { generateArithmeticQuestions } from "../lib/arithmetic";
import { ArithmeticTestSettings } from "../components/ArithmeticTestSettings";
import { QuizFlow } from "../components/quiz/QuizFlow";
import { PageHeader } from "../components/kid/PageHeader";

/** Grown-up controlled generator with every knob (digits, ops, timers…). */
export default function GeneratedTest() {
  const [settings, setSettings] = useState<TestSettings | null>(null);

  if (!settings) {
    return (
      <div>
        <PageHeader title="Custom generator" emoji="⚙️" back="/grownups" />
        <ArithmeticTestSettings onStartTest={setSettings} />
      </div>
    );
  }

  return (
    <QuizFlow
      type="ARITHMETIC"
      title="Practice test"
      emoji="⚙️"
      backTo="/tests"
      instantFeedback={false}
      timeLimit={(settings.timeLimit || 0) * 60}
      timeLimitPerQuestion={settings.timeLimitPerQuestion || 0}
      makeQuestions={() =>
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
      }
    />
  );
}
