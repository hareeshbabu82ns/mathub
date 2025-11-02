import { Link } from "react-router-dom";
import { useTestSettings } from "../api/test-settings";

export default function Settings() {
  const { data: settings, isLoading, error } = useTestSettings();

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <Link to="/" className="text-primary hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      <h1 className="text-4xl font-bold mb-8">Settings</h1>

      {isLoading && <p>Loading settings...</p>}
      {error && <p className="text-destructive">Error loading settings</p>}

      {settings && (
        <div className="space-y-6">
          {settings.map((setting) => (
            <div key={setting.id} className="bg-card border rounded-lg p-6">
              <h2 className="text-2xl font-semibold mb-4">
                {setting.type} Test Settings
              </h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">
                    Total Questions:
                  </span>
                  <span className="ml-2 font-medium">
                    {setting.settings.totalQuestions}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Time Limit:</span>
                  <span className="ml-2 font-medium">
                    {setting.settings.timeLimit}s
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Time per Question:
                  </span>
                  <span className="ml-2 font-medium">
                    {setting.settings.timeLimitPerQuestion}s
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {settings && settings.length === 0 && (
        <div className="bg-card border rounded-lg p-8">
          <p className="text-muted-foreground">
            No settings configured yet. Settings management will be migrated
            from legacy client.
          </p>
        </div>
      )}
    </div>
  );
}
