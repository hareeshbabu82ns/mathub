import { Link } from "react-router-dom";

export default function AbacusTest() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Link to="/" className="text-primary hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      <h1 className="text-4xl font-bold mb-8">Abacus Test</h1>

      <div className="bg-card border rounded-lg p-8">
        <p className="text-muted-foreground">
          Abacus test functionality will be migrated from legacy client.
        </p>
        <p className="mt-4 text-sm">
          This will include abacus visualization, number generation, timer, and
          performance tracking.
        </p>
      </div>
    </div>
  );
}
