import { useState } from "react";
import { Link } from "react-router-dom";
import type { Question, TestSettings } from "../types";
import { ArithmeticTestSettings } from "../components/ArithmeticTestSettings";
import { ArithmeticTestExecute } from "../components/ArithmeticTestExecute";
import { ArithmeticTestSummary } from "../components/ArithmeticTestSummary";

type TestScreen = "settings" | "execute" | "summary";

export default function ArithmeticTest() {
  const [screen, setScreen] = useState<TestScreen>("settings");
  const [testSettings, setTestSettings] = useState<TestSettings | null>(null);
  const [testQuestions, setTestQuestions] = useState<Question[]>([]);
  const [testAnswers, setTestAnswers] = useState<string[]>([]);
  const [timeElapsed, setTimeElapsed] = useState(0);

  const handleStartTest = (settings: TestSettings) => {
    setTestSettings(settings);
    setScreen("execute");
  };

  const handleTestComplete = (
    questions: Question[],
    answers: string[],
    elapsed: number
  ) => {
    setTestQuestions(questions);
    setTestAnswers(answers);
    setTimeElapsed(elapsed);
    setScreen("summary");
  };

  const handleRestart = () => {
    // Restart with same settings
    setScreen("execute");
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header - only show on settings screen */}
      {screen === "settings" && (
        <>
          <div className="mb-4 md:mb-6">
            <Link
              to="/"
              className="text-primary hover:underline text-sm md:text-base"
            >
              ← Back to Dashboard
            </Link>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold mb-6 md:mb-8">
            Arithmetic Test
          </h1>
        </>
      )}

      {/* Screen Content */}
      {screen === "settings" && (
        <ArithmeticTestSettings onStartTest={handleStartTest} />
      )}

      {screen === "execute" && testSettings && (
        <ArithmeticTestExecute
          settings={testSettings}
          onComplete={handleTestComplete}
        />
      )}

      {screen === "summary" && (
        <ArithmeticTestSummary
          questions={testQuestions}
          answers={testAnswers}
          timeElapsed={timeElapsed}
          onRestart={handleRestart}
        />
      )}
    </div>
  );
}
