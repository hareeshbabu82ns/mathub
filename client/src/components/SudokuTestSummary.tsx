import { Link } from "react-router-dom";
import type { SudokuGameState } from "../types";
import { Trophy, Clock, Lightbulb, RotateCcw, Home, Star } from "lucide-react";

interface SudokuTestSummaryProps {
  gameState: SudokuGameState;
  onRestart: () => void;
}

export function SudokuTestSummary({
  gameState,
  onRestart,
}: SudokuTestSummaryProps) {
  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  // Calculate performance rating
  const getPerformanceRating = () => {
    const { difficulty, elapsedTime, hintsUsed } = {
      difficulty: gameState.puzzle.difficulty,
      elapsedTime: gameState.elapsedTime,
      hintsUsed: gameState.hintsUsed,
    };

    // Base time targets (in seconds)
    const timeTargets = {
      easy: 600, // 10 minutes
      medium: 900, // 15 minutes
      hard: 1800, // 30 minutes
    };

    const targetTime = timeTargets[difficulty];
    const timeScore = Math.max(0, 100 - (elapsedTime / targetTime) * 100);
    const hintPenalty = hintsUsed * 10;

    const finalScore = Math.max(0, timeScore - hintPenalty);

    if (finalScore >= 80)
      return { rating: "Excellent", stars: 5, color: "text-yellow-500" };
    if (finalScore >= 60)
      return { rating: "Great", stars: 4, color: "text-green-500" };
    if (finalScore >= 40)
      return { rating: "Good", stars: 3, color: "text-blue-500" };
    if (finalScore >= 20)
      return { rating: "Fair", stars: 2, color: "text-orange-500" };
    return { rating: "Completed", stars: 1, color: "text-gray-500" };
  };

  const performance = getPerformanceRating();

  return (
    <div className="container mx-auto px-4 py-6 max-w-2xl">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-4">
          <div className="bg-green-500 text-white rounded-full p-6">
            <Trophy className="h-16 w-16" />
          </div>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-2">
          Puzzle Completed!
        </h1>
        <p className="text-muted-foreground text-lg">
          Congratulations on solving the puzzle
        </p>
      </div>

      {/* Performance Rating */}
      <div className="bg-card rounded-lg shadow-lg p-6 mb-6">
        <div className="text-center mb-4">
          <p className="text-sm text-muted-foreground mb-2">Performance</p>
          <h2 className={`text-4xl font-bold mb-3 ${performance.color}`}>
            {performance.rating}
          </h2>
          <div className="flex justify-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`h-6 w-6 ${
                  i < performance.stars
                    ? `fill-current ${performance.color}`
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Difficulty */}
        <div className="bg-card rounded-lg shadow-md p-4 text-center">
          <div className="flex justify-center mb-2">
            <div className="bg-primary/10 rounded-full p-3">
              <Trophy className="h-6 w-6 text-primary" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-1">Difficulty</p>
          <p className="text-xl font-bold capitalize">
            {gameState.puzzle.difficulty}
          </p>
        </div>

        {/* Time */}
        <div className="bg-card rounded-lg shadow-md p-4 text-center">
          <div className="flex justify-center mb-2">
            <div className="bg-blue-500/10 rounded-full p-3">
              <Clock className="h-6 w-6 text-blue-500" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-1">Time Taken</p>
          <p className="text-xl font-bold">
            {formatTime(gameState.elapsedTime)}
          </p>
        </div>

        {/* Hints Used */}
        <div className="bg-card rounded-lg shadow-md p-4 text-center">
          <div className="flex justify-center mb-2">
            <div className="bg-amber-500/10 rounded-full p-3">
              <Lightbulb className="h-6 w-6 text-amber-500" />
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-1">Hints Used</p>
          <p className="text-xl font-bold">{gameState.hintsUsed}</p>
        </div>
      </div>

      {/* Motivational Message */}
      <div className="bg-primary/5 border-2 border-primary/20 rounded-lg p-4 mb-6 text-center">
        <p className="text-lg font-medium">
          {gameState.hintsUsed === 0 &&
            "Perfect! You solved it without hints! 🎯"}
          {gameState.hintsUsed > 0 &&
            gameState.hintsUsed <= 2 &&
            "Great job! Keep practicing! 💪"}
          {gameState.hintsUsed > 2 &&
            "Well done! Every puzzle makes you better! 🌟"}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3">
        <button
          onClick={onRestart}
          className="w-full py-3 px-6 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors shadow-md flex items-center justify-center gap-2"
        >
          <RotateCcw className="h-5 w-5" />
          Play Again
        </button>

        <Link
          to="/play?c=logic"
          className="w-full py-3 px-6 bg-secondary text-secondary-foreground rounded-lg font-semibold hover:bg-secondary/80 transition-colors shadow-md flex items-center justify-center gap-2"
        >
          <Home className="h-5 w-5" />
          Back to games
        </Link>
      </div>

      {/* Additional Stats */}
      <div className="mt-6 bg-secondary/30 rounded-lg p-4">
        <h3 className="font-semibold mb-3">Puzzle Statistics</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Difficulty Level:</span>
            <span className="font-medium capitalize">
              {gameState.puzzle.difficulty}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Completion Time:</span>
            <span className="font-medium">
              {formatTime(gameState.elapsedTime)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Hints Used:</span>
            <span className="font-medium">{gameState.hintsUsed}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Mistakes Made:</span>
            <span className="font-medium">
              {/* In future, track mistakes during gameplay */}
              Not tracked
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
