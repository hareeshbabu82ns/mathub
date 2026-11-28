import { useState, useEffect } from "react";
import type { SudokuSettings, SudokuDifficulty, TestSettings } from "../types";
import { useTestSetting, useSaveTestSetting } from "../api/test-settings";

interface SudokuTestSettingsProps {
  onStartTest: (settings: SudokuSettings) => void;
}

const DEFAULT_SETTINGS: SudokuSettings = {
  difficulty: "medium",
  hintsAllowed: true,
  maxHints: 3,
  showTimer: true,
  autoSave: true,
  autoSaveInterval: 2, // 2 minutes default
};

export function SudokuTestSettings({ onStartTest }: SudokuTestSettingsProps) {
  const { data: savedSettings } = useTestSetting("SUDOKU");
  const saveSettings = useSaveTestSetting();

  const [settings, setSettings] = useState<SudokuSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (savedSettings?.settings) {
      // Type guard to ensure settings match SudokuSettings structure
      const loadedSettings = savedSettings.settings as unknown;
      if (
        loadedSettings &&
        typeof loadedSettings === "object" &&
        "difficulty" in loadedSettings
      ) {
        setSettings(loadedSettings as SudokuSettings);
      }
    }
  }, [savedSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Save settings to database
    try {
      await saveSettings.mutateAsync({
        type: "SUDOKU",
        settings: settings as unknown as TestSettings,
      });

      // Also save to localStorage for quick access when loading games
      localStorage.setItem("sudoku_user_settings", JSON.stringify(settings));
    } catch (error) {
      console.error("Failed to save settings:", error);
    }

    // Start test with current settings
    onStartTest(settings);
  };

  const handleDifficultyChange = (difficulty: SudokuDifficulty) => {
    setSettings((prev) => ({ ...prev, difficulty }));
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-card rounded-lg shadow-lg p-4 md:p-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">
          Sudoku Settings
        </h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Difficulty Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">
              Difficulty Level
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(["easy", "medium", "hard"] as SudokuDifficulty[]).map(
                (level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => handleDifficultyChange(level)}
                    className={`py-3 px-4 rounded-lg font-medium transition-colors ${
                      settings.difficulty === level
                        ? "bg-primary text-primary-foreground shadow-md"
                        : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    }`}
                  >
                    {level.charAt(0).toUpperCase() + level.slice(1)}
                  </button>
                )
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              {settings.difficulty === "easy" &&
                "Perfect for beginners - more numbers provided"}
              {settings.difficulty === "medium" &&
                "Moderate challenge - balanced puzzle"}
              {settings.difficulty === "hard" &&
                "Expert level - fewer clues provided"}
            </p>
          </div>

          {/* Hints Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="hintsAllowed" className="text-sm font-medium">
                Enable Hints
              </label>
              <input
                type="checkbox"
                id="hintsAllowed"
                checked={settings.hintsAllowed}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    hintsAllowed: e.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-gray-300"
              />
            </div>

            {settings.hintsAllowed && (
              <div>
                <label
                  htmlFor="maxHints"
                  className="block text-sm font-medium mb-2"
                >
                  Maximum Hints: {settings.maxHints}
                </label>
                <input
                  type="range"
                  id="maxHints"
                  min="1"
                  max="10"
                  value={settings.maxHints}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      maxHints: parseInt(e.target.value),
                    }))
                  }
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>1</span>
                  <span>10</span>
                </div>
              </div>
            )}
          </div>

          {/* Timer Settings */}
          <div className="flex items-center justify-between">
            <label htmlFor="showTimer" className="text-sm font-medium">
              Show Timer
            </label>
            <input
              type="checkbox"
              id="showTimer"
              checked={settings.showTimer}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  showTimer: e.target.checked,
                }))
              }
              className="h-5 w-5 rounded border-gray-300"
            />
          </div>

          {/* Auto-Save Settings */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="autoSave" className="text-sm font-medium">
                Auto-Save
              </label>
              <input
                type="checkbox"
                id="autoSave"
                checked={settings.autoSave}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    autoSave: e.target.checked,
                  }))
                }
                className="h-5 w-5 rounded border-gray-300"
              />
            </div>

            {settings.autoSave && (
              <div>
                <label
                  htmlFor="autoSaveInterval"
                  className="block text-sm font-medium mb-2"
                >
                  Auto-Save Interval: {settings.autoSaveInterval} minute
                  {settings.autoSaveInterval !== 1 ? "s" : ""}
                </label>
                <input
                  type="range"
                  id="autoSaveInterval"
                  min="1"
                  max="10"
                  value={settings.autoSaveInterval}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      autoSaveInterval: parseInt(e.target.value),
                    }))
                  }
                  className="w-full h-2 bg-secondary rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>1 min</span>
                  <span>10 min</span>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Game will auto-save every {settings.autoSaveInterval} minute
                  {settings.autoSaveInterval !== 1 ? "s" : ""} during gameplay
                </p>
              </div>
            )}
          </div>

          {/* Difficulty Info Card */}
          <div className="bg-secondary/50 rounded-lg p-4 text-sm">
            <h3 className="font-semibold mb-2">About Sudoku</h3>
            <p className="text-muted-foreground">
              Fill the 9×9 grid so that each column, row, and 3×3 box contains
              the numbers 1-9 without repetition. Tap a cell to select it, then
              tap a number to fill it in.
            </p>
          </div>

          {/* Start Button */}
          <button
            type="submit"
            className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors shadow-md"
          >
            Start Sudoku
          </button>
        </form>
      </div>
    </div>
  );
}
