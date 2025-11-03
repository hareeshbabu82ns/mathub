import { useState, useEffect } from "react";
import {
  ARITHMETIC_OPERATIONS_ALL,
  ARITHMETIC_OPERATIONS_DEFAULT,
  ARITHMETIC_OPERATION_CONFIG,
  type ArithmeticOperation,
} from "../lib/arithmetic";
import type { TestSettings } from "../types";
import { useTestSetting, useSaveTestSetting } from "../api/test-settings";

interface ArithmeticTestSettingsProps {
  onStartTest: (settings: TestSettings) => void;
}

const DEFAULT_SETTINGS: TestSettings = {
  totalQuestions: 10,
  maxDigits: 2,
  nonNegative: true,
  nonReminder: true,
  timeLimit: 0,
  timeLimitPerQuestion: 0,
  includingOperations: [...ARITHMETIC_OPERATIONS_DEFAULT],
};

export function ArithmeticTestSettings({
  onStartTest,
}: ArithmeticTestSettingsProps) {
  const { data: savedSettings } = useTestSetting("ARITHMETIC");
  const saveSettings = useSaveTestSetting();

  const [settings, setSettings] = useState<TestSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (savedSettings?.settings) {
      setSettings(savedSettings.settings);
    }
  }, [savedSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    console.log("📝 Attempting to save settings:", settings);

    // Save settings to database
    try {
      const result = await saveSettings.mutateAsync({
        type: "ARITHMETIC",
        settings,
      });
      console.log("✅ Settings saved successfully:", result);
    } catch (error) {
      console.error("❌ Failed to save settings:", error);
    }

    // Start test with current settings
    onStartTest(settings);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
  };

  const toggleOperation = (operation: string) => {
    const operations = settings.includingOperations || [];
    const newOperations = operations.includes(operation)
      ? operations.filter((op) => op !== operation)
      : [...operations, operation];

    // Ensure at least one operation is selected
    if (newOperations.length > 0) {
      setSettings({ ...settings, includingOperations: newOperations });
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-card border rounded-lg p-6">
        <h2 className="text-2xl font-bold mb-6">Test Settings</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Total Questions */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Total Questions: {settings.totalQuestions}
            </label>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={settings.totalQuestions}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  totalQuestions: parseInt(e.target.value),
                })
              }
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>5</span>
              <span>50</span>
            </div>
          </div>

          {/* Max Digits */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Number of Digits: {settings.maxDigits}
            </label>
            <input
              type="range"
              min="1"
              max="5"
              step="1"
              value={settings.maxDigits}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  maxDigits: parseInt(e.target.value),
                })
              }
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>1 (1-9)</span>
              <span>5 (10000-99999)</span>
            </div>
          </div>

          {/* Advanced Operand Limits */}
          <div className="border rounded-lg p-4 space-y-4">
            <div className="font-medium text-sm">
              Advanced: Custom Operand Range (Optional)
            </div>
            <div className="text-xs text-muted-foreground mb-3">
              Override digit-based range with specific min/max values for
              operands. Min is auto-calculated if only Max is provided.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Min Number{" "}
                  {settings.maxNumber && !settings.minNumber && (
                    <span className="text-muted-foreground font-normal">
                      (auto)
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  placeholder={
                    settings.maxNumber && !settings.minNumber
                      ? "Auto-calculated"
                      : "e.g., 10"
                  }
                  value={settings.minNumber || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minNumber: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {settings.maxNumber && !settings.minNumber && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Will use 0 or ~{Math.floor(settings.maxNumber / 10)}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Max Number
                </label>
                <input
                  type="number"
                  placeholder="e.g., 100"
                  value={settings.maxNumber || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      maxNumber: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Result Limits */}
          <div className="border rounded-lg p-4 space-y-4">
            <div className="font-medium text-sm">
              Advanced: Result Range Limits (Optional)
            </div>
            <div className="text-xs text-muted-foreground mb-3">
              Constrain the final result to be within a specific range
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Min Result
                </label>
                <input
                  type="number"
                  placeholder="e.g., 0"
                  value={settings.minSum || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minSum: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Max Result
                </label>
                <input
                  type="number"
                  placeholder="e.g., 200"
                  value={settings.maxSum || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      maxSum: e.target.value
                        ? parseInt(e.target.value)
                        : undefined,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          {/* Operations */}
          <div>
            <label className="block text-sm font-medium mb-3">Operations</label>
            <div className="grid grid-cols-2 gap-3">
              {ARITHMETIC_OPERATIONS_ALL.map((operation) => {
                const config =
                  ARITHMETIC_OPERATION_CONFIG[operation as ArithmeticOperation];
                const isSelected =
                  settings.includingOperations?.includes(operation);
                return (
                  <button
                    key={operation}
                    type="button"
                    onClick={() => toggleOperation(operation)}
                    className={`p-4 border-2 rounded-lg text-left transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/10"
                        : "border-input hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{config.label}</div>
                        <div className="text-2xl text-muted-foreground">
                          {config.symbol}
                        </div>
                      </div>
                      <div
                        className={`w-6 h-6 rounded border-2 flex items-center justify-center ${
                          isSelected
                            ? "border-primary bg-primary"
                            : "border-input"
                        }`}
                      >
                        {isSelected && (
                          <svg
                            className="w-4 h-4 text-primary-foreground"
                            fill="none"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path d="M5 13l4 4L19 7"></path>
                          </svg>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.nonNegative}
                onChange={(e) =>
                  setSettings({ ...settings, nonNegative: e.target.checked })
                }
                className="w-5 h-5 rounded border-input"
              />
              <div>
                <div className="font-medium">No Negative Results</div>
                <div className="text-sm text-muted-foreground">
                  Ensure subtraction results are always positive
                </div>
              </div>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.nonReminder}
                onChange={(e) =>
                  setSettings({ ...settings, nonReminder: e.target.checked })
                }
                className="w-5 h-5 rounded border-input"
              />
              <div>
                <div className="font-medium">No Remainders</div>
                <div className="text-sm text-muted-foreground">
                  Ensure division results are whole numbers
                </div>
              </div>
            </label>
          </div>

          {/* Time Limit */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Total Time Limit (minutes): {settings.timeLimit || "No limit"}
            </label>
            <input
              type="range"
              min="0"
              max="30"
              step="1"
              value={settings.timeLimit}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  timeLimit: parseInt(e.target.value),
                })
              }
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>No limit</span>
              <span>30 min</span>
            </div>
          </div>

          {/* Time Limit Per Question */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Time Per Question (seconds):{" "}
              {settings.timeLimitPerQuestion || "No limit"}
            </label>
            <input
              type="range"
              min="0"
              max="60"
              step="5"
              value={settings.timeLimitPerQuestion}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  timeLimitPerQuestion: parseInt(e.target.value),
                })
              }
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>No limit</span>
              <span>60 sec</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={saveSettings.isPending}
              className="flex-1 px-6 py-3 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50"
            >
              {saveSettings.isPending ? "Starting..." : "Start Test"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-6 py-3 border border-input rounded-md hover:bg-accent transition-colors font-medium"
            >
              Reset
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
