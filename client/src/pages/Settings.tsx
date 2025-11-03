import { Link } from "react-router-dom";
import { useTestSettings } from "../api/test-settings";
import { useTheme } from "../components/theme-provider";

export default function Settings() {
  const { data: settings, isLoading, error } = useTestSettings();
  const { theme, setTheme } = useTheme();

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

      <h1 className="text-3xl md:text-4xl font-bold mb-6 md:mb-8">Settings</h1>

      {/* Theme Settings */}
      <div className="bg-card border rounded-lg p-4 md:p-6 mb-6">
        <h2 className="text-xl md:text-2xl font-semibold mb-4">Appearance</h2>
        <div className="space-y-3">
          <label className="text-sm md:text-base text-muted-foreground">
            Theme
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTheme("light")}
              className={`px-4 py-2 rounded-md border transition-colors ${
                theme === "light"
                  ? "bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent"
              }`}
            >
              Light
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`px-4 py-2 rounded-md border transition-colors ${
                theme === "dark"
                  ? "bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent"
              }`}
            >
              Dark
            </button>
            <button
              onClick={() => setTheme("system")}
              className={`px-4 py-2 rounded-md border transition-colors ${
                theme === "system"
                  ? "bg-primary text-primary-foreground"
                  : "bg-background hover:bg-accent"
              }`}
            >
              System
            </button>
          </div>
        </div>
      </div>

      {/* Test Settings */}
      {isLoading && <p className="text-sm md:text-base">Loading settings...</p>}
      {error && (
        <p className="text-destructive text-sm md:text-base">
          Error loading settings
        </p>
      )}

      {settings && (
        <div className="space-y-4 md:space-y-6">
          <h2 className="text-xl md:text-2xl font-semibold">Test Settings</h2>
          {settings.map((setting) => (
            <div
              key={setting.id}
              className="bg-card border rounded-lg p-4 md:p-6"
            >
              <h3 className="text-lg md:text-2xl font-semibold mb-3 md:mb-4">
                {setting.type} Test
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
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
        <div className="bg-card border rounded-lg p-6 md:p-8">
          <p className="text-sm md:text-base text-muted-foreground">
            No test settings configured yet. Settings management will be
            migrated from legacy client.
          </p>
        </div>
      )}
    </div>
  );
}
