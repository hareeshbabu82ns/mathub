import { useParams, Link, useNavigate } from "react-router-dom";
import { useTest } from "../api/tests";
import { TestSummaryDisplay } from "../components/TestSummaryDisplay";

export default function TestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: test, isLoading, error } = useTest(id!);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="bg-card border rounded-lg p-6 md:p-8 text-center text-sm md:text-base text-muted-foreground">
          Loading test details...
        </div>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="mb-4 md:mb-6">
          <Link
            to="/"
            className="text-primary hover:underline text-sm md:text-base"
          >
            ← Back to Dashboard
          </Link>
        </div>
        <div className="bg-destructive/10 border border-destructive rounded-lg p-6 md:p-8 text-center">
          <p className="text-destructive font-semibold mb-2 text-sm md:text-base">
            Test not found
          </p>
          <p className="text-xs md:text-sm text-muted-foreground">
            The test you're looking for doesn't exist or has been deleted.
          </p>
        </div>
      </div>
    );
  }

  const scorePercent = test.summary
    ? Math.round(
        (test.summary.correctAnswers / test.summary.totalQuestions) * 100
      )
    : null;

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      {/* Header */}
      <div className="mb-4 md:mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Link
          to="/"
          className="text-primary hover:underline text-sm md:text-base"
        >
          ← Back to Dashboard
        </Link>
        <button
          onClick={() => {
            if (test.type === "ARITHMETIC") {
              navigate("/arithmetic");
            } else {
              navigate("/abacus");
            }
          }}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-semibold text-sm md:text-base w-full sm:w-auto"
        >
          Take New {test.type} Test
        </button>
      </div>

      {/* Test Info */}
      <div className="mb-4 md:mb-6">
        <div className="flex items-center gap-2 md:gap-3 mb-2 flex-wrap">
          <h1 className="text-2xl md:text-4xl font-bold">
            {test.type} Test Results
          </h1>
          {scorePercent === 100 && (
            <span className="text-3xl md:text-4xl">🏆</span>
          )}
        </div>
        <p className="text-xs md:text-sm text-muted-foreground">
          Completed on{" "}
          {new Date(test.createdAt).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </p>
      </div>

      {/* Performance Badge */}
      {scorePercent !== null && (
        <div className="flex justify-center mb-4 md:mb-6">
          {scorePercent === 100 && (
            <div className="inline-flex items-center gap-2 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold text-base md:text-lg">
              <span className="text-xl md:text-2xl">🏆</span>
              Perfect Score!
            </div>
          )}
          {scorePercent >= 80 && scorePercent < 100 && (
            <div className="inline-flex items-center gap-2 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold text-base md:text-lg">
              <span className="text-xl md:text-2xl">⭐</span>
              Great Job!
            </div>
          )}
          {scorePercent >= 60 && scorePercent < 80 && (
            <div className="inline-flex items-center gap-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold text-base md:text-lg">
              <span className="text-xl md:text-2xl">👍</span>
              Good Work!
            </div>
          )}
          {scorePercent < 60 && (
            <div className="inline-flex items-center gap-2 bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200 px-4 md:px-6 py-2 md:py-3 rounded-full font-bold text-base md:text-lg">
              <span className="text-xl md:text-2xl">💪</span>
              Keep Practicing!
            </div>
          )}
        </div>
      )}

      {/* Test Details */}
      {test.summary && (
        <TestSummaryDisplay
          questions={test.questions}
          answers={test.answers.map((a) => a.value)}
          summary={test.summary}
        />
      )}

      {!test.summary && (
        <div className="bg-card border rounded-lg p-6 md:p-8 text-center text-sm md:text-base text-muted-foreground">
          <p>No summary available for this test.</p>
        </div>
      )}
    </div>
  );
}
