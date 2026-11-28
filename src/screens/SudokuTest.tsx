import { useState, useEffect } from "react";
import { Link } from "@/lib/router";
import type { SudokuSettings, SudokuGameState } from "../types";
import { SudokuTestSettings } from "../components/SudokuTestSettings";
import { SudokuTestExecute } from "../components/SudokuTestExecute";
import { SudokuTestSummary } from "../components/SudokuTestSummary";
import { Trash2 } from "lucide-react";

type TestScreen = "settings" | "execute" | "summary";

const STORAGE_KEY_PREFIX = "sudoku_saved_game_";
const STORAGE_INDEX_KEY = "sudoku_saved_games_index";

interface SavedGameInfo {
  id: string;
  difficulty: string;
  elapsedTime: number;
  savedAt: number;
  hintsUsed: number;
}

export default function SudokuTest() {
  const [screen, setScreen] = useState<TestScreen>("settings");
  const [testSettings, setTestSettings] = useState<SudokuSettings | null>(null);
  const [gameState, setGameState] = useState<SudokuGameState | null>(null);
  const [savedGames, setSavedGames] = useState<SavedGameInfo[]>([]);
  const [selectedSavedGameId, setSelectedSavedGameId] = useState<string | null>(
    null
  );

  // Load saved games list on mount
  useEffect(() => {
    loadSavedGamesList();
  }, []);

  const loadSavedGamesList = () => {
    try {
      const indexStr = localStorage.getItem(STORAGE_INDEX_KEY);
      if (indexStr) {
        const games = JSON.parse(indexStr) as SavedGameInfo[];
        setSavedGames(games);
      }
    } catch (error) {
      console.error("Failed to load saved games list:", error);
    }
  };

  const handleStartTest = (settings: SudokuSettings) => {
    setTestSettings(settings);
    setSelectedSavedGameId(null); // Starting new game, clear saved game selection
    setScreen("execute");
  };

  const handleGameComplete = (
    completedGameState: SudokuGameState,
    gameId?: string
  ) => {
    setGameState(completedGameState);
    setScreen("summary");

    // Remove the completed game from saved games
    if (gameId) {
      deleteSavedGame(gameId);
    }
  };

  const handleSaveGame = (currentGameState: SudokuGameState) => {
    try {
      // Generate or use existing game ID
      const gameId = selectedSavedGameId || generateGameId();

      // Save the full game state
      localStorage.setItem(
        STORAGE_KEY_PREFIX + gameId,
        JSON.stringify(currentGameState)
      );

      // Update the index
      const gameInfo: SavedGameInfo = {
        id: gameId,
        difficulty: currentGameState.puzzle.difficulty,
        elapsedTime: currentGameState.elapsedTime,
        savedAt: Date.now(),
        hintsUsed: currentGameState.hintsUsed,
      };

      const existingIndex = savedGames.findIndex((g) => g.id === gameId);
      let updatedGames: SavedGameInfo[];

      if (existingIndex >= 0) {
        // Update existing game
        updatedGames = [...savedGames];
        updatedGames[existingIndex] = gameInfo;
      } else {
        // Add new game
        updatedGames = [...savedGames, gameInfo];
      }

      localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(updatedGames));
      setSavedGames(updatedGames);
      setSelectedSavedGameId(gameId);

      alert("Game saved successfully!");
    } catch (error) {
      console.error("Failed to save game:", error);
      alert("Failed to save game. Please try again.");
    }
  };

  const handleRestart = () => {
    // Restart with same settings
    setScreen("execute");
    setGameState(null);
    setSelectedSavedGameId(null);
  };

  const handleBackToSettings = () => {
    setScreen("settings");
    setSelectedSavedGameId(null);
  };

  const handleLoadSavedGame = async (gameId: string) => {
    try {
      const savedStateStr = localStorage.getItem(STORAGE_KEY_PREFIX + gameId);
      if (!savedStateStr) {
        alert("Saved game not found!");
        return;
      }

      const savedState = JSON.parse(savedStateStr) as SudokuGameState;

      // Load settings from database or use saved game settings
      let settings: SudokuSettings;

      // Try to get saved settings from database first
      const savedSettings = await new Promise<SudokuSettings | null>(
        (resolve) => {
          try {
            // This will be available from the query hook
            const settingsStr = localStorage.getItem("sudoku_user_settings");
            if (settingsStr) {
              resolve(JSON.parse(settingsStr) as SudokuSettings);
            } else {
              resolve(null);
            }
          } catch {
            resolve(null);
          }
        }
      );

      if (savedSettings) {
        // Use saved settings but maintain difficulty from the game
        settings = {
          ...savedSettings,
          difficulty: savedState.puzzle.difficulty,
        };
      } else {
        // Fallback to basic settings
        settings = {
          difficulty: savedState.puzzle.difficulty,
          hintsAllowed: true,
          maxHints: 10,
          showTimer: true,
          autoSave: true,
          autoSaveInterval: 2,
        };
      }

      setTestSettings(settings);
      setSelectedSavedGameId(gameId);
      setScreen("execute");
    } catch (error) {
      console.error("Failed to load saved game:", error);
      alert("Failed to load saved game. Please try again.");
    }
  };

  const deleteSavedGame = (gameId: string) => {
    try {
      // Remove from localStorage
      localStorage.removeItem(STORAGE_KEY_PREFIX + gameId);

      // Update index
      const updatedGames = savedGames.filter((g) => g.id !== gameId);
      localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(updatedGames));
      setSavedGames(updatedGames);

      if (selectedSavedGameId === gameId) {
        setSelectedSavedGameId(null);
      }
    } catch (error) {
      console.error("Failed to delete saved game:", error);
    }
  };

  const generateGameId = () => {
    return `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  };

  const formatSavedGameTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="mx-auto max-w-4xl xl:max-w-6xl">
      {/* Header - only show on settings screen */}
      {screen === "settings" && (
        <>
          <div className="mb-4 md:mb-6">
            <Link
              to="/play?c=logic"
              className="btn-ghost inline-block px-4 py-2 text-sm md:text-base"
            >
              ← Back to games
            </Link>
          </div>

          <div className="text-center mb-6 md:mb-8">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Sudoku</h1>
            <p className="text-muted-foreground">
              Challenge your logic with the classic puzzle game
            </p>
          </div>

          {/* Show saved games list if available */}
          {savedGames.length > 0 && (
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-3">Saved Games</h2>
              <div className="space-y-3">
                {savedGames
                  .sort((a, b) => b.savedAt - a.savedAt)
                  .map((game) => (
                    <div
                      key={game.id}
                      className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg p-4"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-lg capitalize">
                              {game.difficulty} Puzzle
                            </h3>
                            <span className="text-xs text-muted-foreground">
                              {new Date(game.savedAt).toLocaleDateString()}{" "}
                              {new Date(game.savedAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Time: {formatSavedGameTime(game.elapsedTime)} •
                            Hints used: {game.hintsUsed}
                          </p>
                        </div>
                        <div className="flex gap-2 w-full sm:w-auto">
                          <button
                            onClick={() => handleLoadSavedGame(game.id)}
                            className="flex-1 sm:flex-none px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
                          >
                            Continue
                          </button>
                          <button
                            onClick={() => deleteSavedGame(game.id)}
                            className="px-3 py-2 bg-destructive text-destructive-foreground rounded-lg font-medium hover:bg-destructive/90 transition-colors"
                            title="Delete saved game"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Settings Screen */}
      {screen === "settings" && (
        <SudokuTestSettings onStartTest={handleStartTest} />
      )}

      {/* Execute Screen */}
      {screen === "execute" && testSettings && (
        <SudokuTestExecute
          settings={testSettings}
          savedGameId={selectedSavedGameId}
          onComplete={handleGameComplete}
          onSave={handleSaveGame}
          onBack={handleBackToSettings}
        />
      )}

      {/* Summary Screen */}
      {screen === "summary" && gameState && (
        <SudokuTestSummary gameState={gameState} onRestart={handleRestart} />
      )}
    </div>
  );
}
