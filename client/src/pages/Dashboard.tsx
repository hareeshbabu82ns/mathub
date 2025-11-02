import { Link } from "react-router-dom";
import { useTests } from "../api/tests";

export default function Dashboard() {
  const { data: tests, isLoading, error } = useTests();

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-4xl font-bold mb-8">MathHub Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Link
          to="/arithmetic"
          className="p-8 bg-card border rounded-lg hover:shadow-lg transition-shadow"
        >
          <h2 className="text-2xl font-semibold mb-2">Arithmetic Test</h2>
          <p className="text-muted-foreground">
            Practice basic arithmetic operations
          </p>
        </Link>

        <Link
          to="/abacus"
          className="p-8 bg-card border rounded-lg hover:shadow-lg transition-shadow"
        >
          <h2 className="text-2xl font-semibold mb-2">Abacus Test</h2>
          <p className="text-muted-foreground">
            Mental math with abacus visualization
          </p>
        </Link>
      </div>

      <div className="mb-4 flex justify-between items-center">
        <h2 className="text-2xl font-bold">Recent Tests</h2>
        <Link to="/settings" className="text-primary hover:underline">
          Settings
        </Link>
      </div>

      {isLoading && <p>Loading tests...</p>}
      {error && <p className="text-destructive">Error loading tests</p>}

      {tests && tests.length === 0 && (
        <p className="text-muted-foreground">No tests yet. Start practicing!</p>
      )}

      {tests && tests.length > 0 && (
        <div className="space-y-4">
          {tests.slice(0, 10).map((test) => (
            <div key={test.id} className="p-4 bg-card border rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{test.type} Test</h3>
                  <p className="text-sm text-muted-foreground">
                    {new Date(test.createdAt).toLocaleString()}
                  </p>
                </div>
                {test.summary && (
                  <div className="text-right">
                    <p className="text-lg font-semibold">
                      {test.summary.correctAnswers}/
                      {test.summary.totalQuestions}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {Math.round(
                        (test.summary.correctAnswers /
                          test.summary.totalQuestions) *
                          100
                      )}
                      % correct
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
