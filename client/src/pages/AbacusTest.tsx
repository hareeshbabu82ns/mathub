import { Link } from "react-router-dom";

export default function AbacusTest() {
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

      <h1 className="text-3xl md:text-4xl font-bold mb-6 md:mb-8">
        Abacus Test
      </h1>

      <div className="bg-card border rounded-lg p-6 md:p-8">
        <p className="text-sm md:text-base text-muted-foreground">
          Abacus test functionality will be migrated from legacy client.
        </p>
        <p className="mt-4 text-xs md:text-sm">
          This will include abacus visualization, number generation, timer, and
          performance tracking.
        </p>
      </div>
    </div>
  );
}
