import { Link } from "react-router-dom";
import { useTests } from "../api/tests";
import { useMemo } from "react";
import { formatTime } from "../lib/arithmetic";

export default function Dashboard() {
  const { data: tests, isLoading, error } = useTests();

  // Calculate important metrics
  const metrics = useMemo(() => {
    if (!tests || tests.length === 0) {
      return {
        totalTests: 0,
        arithmeticTests: 0,
        abacusTests: 0,
        averageScore: 0,
        totalQuestions: 0,
        totalCorrect: 0,
        recentAverage: 0,
        bestScore: 0,
        totalTimeSpent: 0,
      };
    }

    const arithmeticTests = tests.filter((t) => t.type === "ARITHMETIC");
    const abacusTests = tests.filter((t) => t.type === "ABACUS");

    const testsWithSummary = tests.filter((t) => t.summary);
    const totalQuestions = testsWithSummary.reduce(
      (sum, t) => sum + (t.summary?.totalQuestions || 0),
      0
    );
    const totalCorrect = testsWithSummary.reduce(
      (sum, t) => sum + (t.summary?.correctAnswers || 0),
      0
    );
    const averageScore =
      totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;

    // Recent tests (last 5)
    const recentTests = testsWithSummary.slice(0, 5);
    const recentQuestions = recentTests.reduce(
      (sum, t) => sum + (t.summary?.totalQuestions || 0),
      0
    );
    const recentCorrect = recentTests.reduce(
      (sum, t) => sum + (t.summary?.correctAnswers || 0),
      0
    );
    const recentAverage =
      recentQuestions > 0 ? (recentCorrect / recentQuestions) * 100 : 0;

    // Best score
    const bestScore = testsWithSummary.reduce((best, t) => {
      if (!t.summary) return best;
      const score = (t.summary.correctAnswers / t.summary.totalQuestions) * 100;
      return score > best ? score : best;
    }, 0);

    // Total time spent
    const totalTimeSpent = testsWithSummary.reduce(
      (sum, t) => sum + (t.summary?.totalTime || 0),
      0
    );

    return {
      totalTests: tests.length,
      arithmeticTests: arithmeticTests.length,
      abacusTests: abacusTests.length,
      averageScore,
      totalQuestions,
      totalCorrect,
      recentAverage,
      bestScore,
      totalTimeSpent,
    };
  }, [tests]);

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <h1 className="text-3xl md:text-4xl font-bold mb-6 md:mb-8">
        MathHub Dashboard
      </h1>

      {/* Important Metrics */}
      {tests && tests.length > 0 && (
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl md:text-2xl font-bold mb-3 md:mb-4">
            Your Progress
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-3 md:mb-4">
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Total Tests
              </div>
              <div className="text-2xl md:text-3xl font-bold">
                {metrics.totalTests}
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Average Score
              </div>
              <div className="text-2xl md:text-3xl font-bold text-primary">
                {Math.round(metrics.averageScore)}%
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Best Score
              </div>
              <div className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400">
                {Math.round(metrics.bestScore)}%
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Recent Avg
              </div>
              <div className="text-2xl md:text-3xl font-bold text-blue-600 dark:text-blue-400">
                {Math.round(metrics.recentAverage)}%
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Questions Answered
              </div>
              <div className="text-lg md:text-2xl font-semibold">
                {metrics.totalCorrect}/{metrics.totalQuestions}
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Arithmetic Tests
              </div>
              <div className="text-lg md:text-2xl font-semibold">
                {metrics.arithmeticTests}
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Abacus Tests
              </div>
              <div className="text-lg md:text-2xl font-semibold">
                {metrics.abacusTests}
              </div>
            </div>
            <div className="bg-card border rounded-lg p-3 md:p-4">
              <div className="text-xs md:text-sm text-muted-foreground mb-1">
                Time Spent
              </div>
              <div className="text-lg md:text-2xl font-semibold">
                {formatTime(metrics.totalTimeSpent)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Test Cards */}
      <div className="mb-6 md:mb-8">
        <h2 className="text-xl md:text-2xl font-bold mb-3 md:mb-4">
          Start a Test
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <Link
            to="/arithmetic"
            className="p-6 md:p-8 bg-card border rounded-lg hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl md:text-2xl font-semibold mb-2">
                  Arithmetic Test
                </h3>
                <p className="text-sm md:text-base text-muted-foreground">
                  Practice basic arithmetic operations
                </p>
              </div>
              <div className="text-3xl md:text-4xl">🔢</div>
            </div>
            {metrics.arithmeticTests > 0 && (
              <div className="mt-4 pt-4 border-t">
                <div className="text-xs md:text-sm text-muted-foreground">
                  Completed {metrics.arithmeticTests} times
                </div>
              </div>
            )}
          </Link>

          <Link
            to="/abacus"
            className="p-6 md:p-8 bg-card border rounded-lg hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl md:text-2xl font-semibold mb-2">
                  Abacus Test
                </h3>
                <p className="text-sm md:text-base text-muted-foreground">
                  Mental math with abacus visualization
                </p>
              </div>
              <div className="text-3xl md:text-4xl">🧮</div>
            </div>
            {metrics.abacusTests > 0 && (
              <div className="mt-4 pt-4 border-t">
                <div className="text-xs md:text-sm text-muted-foreground">
                  Completed {metrics.abacusTests} times
                </div>
              </div>
            )}
          </Link>
        </div>
      </div>

      {/* Recent Tests */}
      <div className="mb-3 md:mb-4 flex justify-between items-center">
        <h2 className="text-xl md:text-2xl font-bold">Recent Tests</h2>
      </div>

      {isLoading && (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground">
          Loading tests...
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive rounded-lg p-4 text-destructive">
          Error loading tests. Please try again.
        </div>
      )}

      {tests && tests.length === 0 && (
        <div className="bg-card border rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">📚</div>
          <p className="text-xl font-semibold mb-2">No tests yet</p>
          <p className="text-muted-foreground">
            Start your learning journey by taking your first test!
          </p>
        </div>
      )}

      {tests && tests.length > 0 && (
        <div className="space-y-3 md:space-y-4">
          {tests.slice(0, 10).map((test) => {
            const scorePercent = test.summary
              ? Math.round(
                  (test.summary.correctAnswers / test.summary.totalQuestions) *
                    100
                )
              : null;

            return (
              <Link
                key={test.id}
                to={`/test/${test.id}`}
                className="block p-3 md:p-4 bg-card border rounded-lg hover:shadow-md hover:border-primary/50 transition-all cursor-pointer"
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-sm md:text-base truncate">
                        {test.type} Test
                      </h3>
                      {scorePercent !== null && scorePercent === 100 && (
                        <span className="text-yellow-500 flex-shrink-0">
                          🏆
                        </span>
                      )}
                    </div>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {new Date(test.createdAt).toLocaleString(undefined, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </p>
                    {test.summary && (
                      <div className="flex gap-2 md:gap-4 mt-2 text-xs md:text-sm flex-wrap">
                        <span className="text-muted-foreground">
                          {test.summary.totalQuestions} questions
                        </span>
                        <span className="text-muted-foreground">
                          {formatTime(test.summary.totalTime)}
                        </span>
                      </div>
                    )}
                  </div>
                  {test.summary && (
                    <div className="text-right flex-shrink-0">
                      <div
                        className={`text-2xl md:text-3xl font-bold ${
                          scorePercent! >= 80
                            ? "text-green-600 dark:text-green-400"
                            : scorePercent! >= 60
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-orange-600 dark:text-orange-400"
                        }`}
                      >
                        {scorePercent}%
                      </div>
                      <p className="text-xs md:text-sm text-muted-foreground whitespace-nowrap">
                        {test.summary.correctAnswers}/
                        {test.summary.totalQuestions} correct
                      </p>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
