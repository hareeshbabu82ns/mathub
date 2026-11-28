import { useState, useEffect, useCallback } from "react";
import type { SudokuSettings, SudokuGameState } from "../types";
import {
  generateSudokuPuzzle,
  isPuzzleComplete,
  getHint,
  isCellError,
} from "../lib/sudoku";
import {
  Play,
  Pause,
  Lightbulb,
  RotateCcw,
  Save,
  Clock,
  CheckCircle2,
} from "lucide-react";

interface SudokuTestExecuteProps {
  settings: SudokuSettings;
  savedGameId?: string | null;
  onComplete: (gameState: SudokuGameState, gameId?: string) => void;
  onSave: (gameState: SudokuGameState) => void;
  onBack: () => void;
}

const STORAGE_KEY_PREFIX = "sudoku_saved_game_";

export function SudokuTestExecute({
  settings,
  savedGameId,
  onComplete,
  onSave,
  onBack,
}: SudokuTestExecuteProps) {
  // Initialize game state
  const [gameState, setGameState] = useState<SudokuGameState>(() => {
    // Try to load saved game if savedGameId is provided
    if (savedGameId) {
      try {
        const savedStateStr = localStorage.getItem(
          STORAGE_KEY_PREFIX + savedGameId
        );
        if (savedStateStr) {
          const savedState = JSON.parse(savedStateStr) as SudokuGameState;
          // Adjust start time to account for elapsed time
          return {
            ...savedState,
            startTime: Date.now() - savedState.elapsedTime * 1000,
          };
        }
      } catch (error) {
        console.error("Failed to load saved game:", error);
      }
    }

    // Generate new puzzle if no saved game
    const puzzle = generateSudokuPuzzle(settings.difficulty);
    return {
      puzzle,
      currentGrid: puzzle.puzzle.map((row) => [...row]),
      startTime: Date.now(),
      elapsedTime: 0,
      hintsUsed: 0,
      completed: false,
      paused: false,
    };
  });

  const [selectedCell, setSelectedCell] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [lastAutoSave, setLastAutoSave] = useState<number>(Date.now());
  const [showAutoSaveIndicator, setShowAutoSaveIndicator] = useState(false);

  // Timer effect
  useEffect(() => {
    if (gameState.completed || gameState.paused) return;

    const interval = setInterval(() => {
      setGameState((prev) => ({
        ...prev,
        elapsedTime: Math.floor((Date.now() - prev.startTime) / 1000),
      }));
    }, 1000);

    return () => clearInterval(interval);
  }, [gameState.completed, gameState.paused, gameState.startTime]);

  // Auto-save effect
  useEffect(() => {
    if (!settings.autoSave || gameState.completed || gameState.paused) {
      return;
    }

    const autoSaveInterval = setInterval(() => {
      const now = Date.now();
      const timeSinceLastSave = now - lastAutoSave;
      const autoSaveIntervalMs = settings.autoSaveInterval * 60 * 1000;

      if (timeSinceLastSave >= autoSaveIntervalMs) {
        console.log("Auto-saving game...");
        onSave(gameState);
        setLastAutoSave(now);

        // Show indicator
        setShowAutoSaveIndicator(true);
        setTimeout(() => setShowAutoSaveIndicator(false), 3000); // Hide after 3 seconds
      }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(autoSaveInterval);
  }, [
    settings.autoSave,
    settings.autoSaveInterval,
    gameState,
    gameState.completed,
    gameState.paused,
    lastAutoSave,
    onSave,
  ]);

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  // Handle cell selection
  const handleCellClick = (row: number, col: number) => {
    // Don't allow selecting initial cells
    if (gameState.puzzle.puzzle[row][col] !== 0) return;

    setSelectedCell({ row, col });
  };

  // Handle number input
  const handleNumberInput = useCallback(
    (num: number) => {
      if (!selectedCell || gameState.completed) return;

      const { row, col } = selectedCell;

      // Don't allow changing initial cells
      if (gameState.puzzle.puzzle[row][col] !== 0) return;

      setGameState((prev) => {
        const newGrid = prev.currentGrid.map((r) => [...r]);
        newGrid[row][col] = num;

        // Check if puzzle is complete
        const isComplete = isPuzzleComplete(newGrid, prev.puzzle.solution);

        if (isComplete) {
          const finalState = {
            ...prev,
            currentGrid: newGrid,
            completed: true,
            elapsedTime: Math.floor((Date.now() - prev.startTime) / 1000),
          };
          onComplete(finalState, savedGameId || undefined);
          return finalState;
        }

        return {
          ...prev,
          currentGrid: newGrid,
        };
      });
    },
    [
      selectedCell,
      gameState.completed,
      gameState.puzzle.puzzle,
      onComplete,
      savedGameId,
    ]
  );

  // Handle clear cell
  const handleClear = useCallback(() => {
    if (!selectedCell || gameState.completed) return;

    const { row, col } = selectedCell;

    // Don't allow clearing initial cells
    if (gameState.puzzle.puzzle[row][col] !== 0) return;

    setGameState((prev) => {
      const newGrid = prev.currentGrid.map((r) => [...r]);
      newGrid[row][col] = 0;
      return {
        ...prev,
        currentGrid: newGrid,
      };
    });
  }, [selectedCell, gameState.completed, gameState.puzzle.puzzle]);

  // Handle hint
  const handleHint = () => {
    if (
      gameState.hintsUsed >= settings.maxHints ||
      !settings.hintsAllowed ||
      gameState.completed
    )
      return;

    const hint = getHint(gameState.currentGrid, gameState.puzzle.solution);
    if (hint) {
      setGameState((prev) => {
        const newGrid = prev.currentGrid.map((r) => [...r]);
        newGrid[hint.row][hint.col] = hint.value;
        return {
          ...prev,
          currentGrid: newGrid,
          hintsUsed: prev.hintsUsed + 1,
        };
      });
      setSelectedCell(null);
    }
  };

  // Handle pause/resume
  const togglePause = () => {
    setGameState((prev) => {
      if (prev.paused) {
        // Resuming - adjust start time
        return {
          ...prev,
          paused: false,
          startTime: Date.now() - prev.elapsedTime * 1000,
        };
      } else {
        // Pausing
        return {
          ...prev,
          paused: true,
        };
      }
    });
  };

  // Handle save
  const handleSaveGame = () => {
    onSave(gameState);
    setLastAutoSave(Date.now()); // Update last save time to prevent immediate auto-save
  };

  // Handle restart
  const handleRestart = () => {
    const puzzle = generateSudokuPuzzle(settings.difficulty);
    setGameState({
      puzzle,
      currentGrid: puzzle.puzzle.map((row) => [...row]),
      startTime: Date.now(),
      elapsedTime: 0,
      hintsUsed: 0,
      completed: false,
      paused: false,
    });
    setSelectedCell(null);
  };

  // Keyboard input
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (gameState.completed || gameState.paused) return;

      if (e.key >= "1" && e.key <= "9") {
        handleNumberInput(parseInt(e.key));
      } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [handleNumberInput, handleClear, gameState.completed, gameState.paused]);

  const isCellInitial = (row: number, col: number) =>
    gameState.puzzle.puzzle[row][col] !== 0;

  const isCellSelected = (row: number, col: number) =>
    selectedCell?.row === row && selectedCell?.col === col;

  const isCellHighlighted = (row: number, col: number) => {
    if (!selectedCell) return false;
    return (
      selectedCell.row === row ||
      selectedCell.col === col ||
      (Math.floor(selectedCell.row / 3) === Math.floor(row / 3) &&
        Math.floor(selectedCell.col / 3) === Math.floor(col / 3))
    );
  };

  const hasError = (row: number, col: number) => {
    if (!showErrors) return false;
    return isCellError(
      gameState.currentGrid,
      gameState.puzzle.solution,
      row,
      col
    );
  };

  return (
    <div className="container mx-auto px-2 sm:px-4 py-4 max-w-2xl">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-primary hover:underline text-sm md:text-base cursor-pointer"
        >
          ← Back
        </button>
        {gameState.completed && (
          <div className="flex items-center gap-2 text-green-600 font-semibold">
            <CheckCircle2 className="h-5 w-5" />
            <span>Completed!</span>
          </div>
        )}
      </div>

      {/* Auto-save Indicator */}
      {showAutoSaveIndicator && (
        <div className="mb-3 bg-green-100 dark:bg-green-900/30 border-2 border-green-500 rounded-lg p-2 text-center animate-pulse">
          <p className="text-sm font-medium text-green-700 dark:text-green-300">
            ✓ Game auto-saved
          </p>
        </div>
      )}

      {/* Controls Bar */}
      <div className="bg-card rounded-lg shadow-md p-3 mb-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          {/* Timer and Auto-save Status */}
          <div className="flex items-center gap-3">
            {settings.showTimer && (
              <div className="flex items-center gap-2 text-lg font-mono">
                <Clock className="h-5 w-5" />
                <span>{formatTime(gameState.elapsedTime)}</span>
              </div>
            )}
            {settings.autoSave && !gameState.completed && !gameState.paused && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Save className="h-3 w-3" />
                <span>Auto-save: {settings.autoSaveInterval}m</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={togglePause}
              disabled={gameState.completed}
              className="p-2 rounded-lg bg-secondary hover:bg-secondary/80 disabled:opacity-50"
              title={gameState.paused ? "Resume" : "Pause"}
            >
              {gameState.paused ? (
                <Play className="h-5 w-5" />
              ) : (
                <Pause className="h-5 w-5" />
              )}
            </button>

            {settings.hintsAllowed && (
              <button
                onClick={handleHint}
                disabled={
                  gameState.hintsUsed >= settings.maxHints ||
                  gameState.completed ||
                  gameState.paused
                }
                className="flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 text-sm"
                title="Get Hint"
              >
                <Lightbulb className="h-4 w-4" />
                <span>
                  {gameState.hintsUsed}/{settings.maxHints}
                </span>
              </button>
            )}

            <button
              onClick={() => setShowErrors(!showErrors)}
              disabled={gameState.completed || gameState.paused}
              className={`px-3 py-2 rounded-lg text-sm ${
                showErrors
                  ? "bg-red-500 text-white"
                  : "bg-secondary hover:bg-secondary/80"
              } disabled:opacity-50`}
              title="Toggle Error Display"
            >
              Errors
            </button>

            <button
              onClick={handleSaveGame}
              disabled={gameState.completed || gameState.paused}
              className="p-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 relative"
              title={
                settings.autoSave
                  ? `Manual Save (Auto-save every ${settings.autoSaveInterval}m)`
                  : "Save Game"
              }
            >
              <Save className="h-5 w-5" />
              {settings.autoSave && (
                <span
                  className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-card"
                  title="Auto-save enabled"
                />
              )}
            </button>

            <button
              onClick={handleRestart}
              className="p-2 rounded-lg bg-secondary hover:bg-secondary/80"
              title="New Game"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Paused Overlay */}
      {gameState.paused && (
        <div className="mb-4 bg-yellow-100 dark:bg-yellow-900/30 border-2 border-yellow-500 rounded-lg p-4 text-center">
          <p className="text-lg font-semibold">Game Paused</p>
          <p className="text-sm text-muted-foreground">
            Click the play button to resume
          </p>
        </div>
      )}

      {/* Sudoku Grid */}
      <div
        className={`bg-card rounded-lg shadow-lg p-2 sm:p-4 mb-4 ${
          gameState.paused ? "blur-md pointer-events-none" : ""
        }`}
      >
        <div className="aspect-square max-w-full mx-auto">
          <div className="grid grid-cols-9 gap-0 border-4 border-foreground rounded">
            {gameState.currentGrid.map((row, rowIndex) =>
              row.map((cell, colIndex) => {
                const isInitial = isCellInitial(rowIndex, colIndex);
                const isSelected = isCellSelected(rowIndex, colIndex);
                const isHighlighted = isCellHighlighted(rowIndex, colIndex);
                const hasErr = hasError(rowIndex, colIndex);
                const isRightBorder = (colIndex + 1) % 3 === 0 && colIndex < 8;
                const isBottomBorder = (rowIndex + 1) % 3 === 0 && rowIndex < 8;

                return (
                  <button
                    key={`${rowIndex}-${colIndex}`}
                    onClick={() => handleCellClick(rowIndex, colIndex)}
                    disabled={isInitial || gameState.completed}
                    className={`
                      aspect-square flex items-center justify-center text-lg sm:text-xl md:text-2xl font-semibold
                      border border-border transition-colors
                      ${isRightBorder ? "border-r-2 border-r-foreground" : ""}
                      ${isBottomBorder ? "border-b-2 border-b-foreground" : ""}
                      ${
                        isInitial
                          ? "bg-secondary/50 font-bold"
                          : "bg-background"
                      }
                      ${isSelected ? "bg-primary/20 ring-2 ring-primary" : ""}
                      ${isHighlighted && !isSelected ? "bg-primary/10" : ""}
                      ${hasErr ? "bg-red-500/20 text-red-600" : ""}
                      ${
                        !isInitial && !gameState.completed
                          ? "hover:bg-primary/5 cursor-pointer"
                          : ""
                      }
                      disabled:cursor-not-allowed
                    `}
                  >
                    {cell !== 0 ? cell : ""}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Number Input Pad */}
      {!gameState.completed && (
        <div className="bg-card rounded-lg shadow-md p-3">
          <div className="grid grid-cols-5 gap-2 max-w-md mx-auto">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => handleNumberInput(num)}
                disabled={!selectedCell || gameState.paused}
                className="aspect-square flex items-center justify-center text-xl sm:text-2xl font-semibold bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {num}
              </button>
            ))}
            <button
              onClick={handleClear}
              disabled={!selectedCell || gameState.paused}
              className="aspect-square flex items-center justify-center text-base sm:text-lg font-semibold bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Clear
            </button>
          </div>
          <p className="text-center text-sm text-muted-foreground mt-3">
            Select a cell, then tap a number or use your keyboard
          </p>
        </div>
      )}

      {/* Instructions */}
      {!gameState.completed && (
        <div className="mt-4 bg-secondary/30 rounded-lg p-3 text-sm text-muted-foreground">
          <p className="font-semibold mb-1">How to play:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Tap a cell to select it</li>
            <li>Tap a number or use keyboard (1-9) to fill the cell</li>
            <li>Each row, column, and 3×3 box must contain 1-9</li>
            <li>Use hints if you get stuck</li>
            <li>Save your progress anytime</li>
          </ul>
        </div>
      )}
    </div>
  );
}
