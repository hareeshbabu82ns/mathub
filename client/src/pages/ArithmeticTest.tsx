import { Link } from "react-router-dom";

export default function ArithmeticTest() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Link to="/" className="text-primary hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      <h1 className="text-4xl font-bold mb-8">Arithmetic Test</h1>

      <div className="bg-card border rounded-lg p-8">
        <p className="text-muted-foreground">
          Arithmetic test functionality will be migrated from legacy client.
        </p>
        <p className="mt-4 text-sm">
          This will include question generation, timer, answer validation, and
          summary statistics.
        </p>
      </div>
    </div>
  );
}
