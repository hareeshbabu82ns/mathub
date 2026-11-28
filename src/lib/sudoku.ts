import type { SudokuDifficulty, SudokuPuzzle } from "../types";

/**
 * Sudoku puzzle generator and solver utilities
 */

// Helper function to create an empty 9x9 grid
function createEmptyGrid(): number[][] {
  return Array(9)
    .fill(0)
    .map(() => Array(9).fill(0));
}

// Helper function to copy a grid
function copyGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row]);
}

// Check if a number can be placed in a specific position
export function isValidMove(
  grid: number[][],
  row: number,
  col: number,
  num: number
): boolean {
  // Check row
  for (let x = 0; x < 9; x++) {
    if (grid[row][x] === num) return false;
  }

  // Check column
  for (let x = 0; x < 9; x++) {
    if (grid[x][col] === num) return false;
  }

  // Check 3x3 box
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (grid[boxRow + i][boxCol + j] === num) return false;
    }
  }

  return true;
}

// Solve sudoku using backtracking
function solveSudoku(grid: number[][]): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        for (let num = 1; num <= 9; num++) {
          if (isValidMove(grid, row, col, num)) {
            grid[row][col] = num;

            if (solveSudoku(grid)) {
              return true;
            }

            grid[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

// Generate a complete valid Sudoku grid
function generateCompleteGrid(): number[][] {
  const grid = createEmptyGrid();

  // Fill diagonal 3x3 boxes first (they're independent)
  for (let box = 0; box < 9; box += 3) {
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    // Shuffle numbers
    for (let i = nums.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nums[i], nums[j]] = [nums[j], nums[i]];
    }

    let idx = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        grid[box + i][box + j] = nums[idx++];
      }
    }
  }

  // Solve the rest
  solveSudoku(grid);
  return grid;
}

// Remove numbers from grid to create puzzle based on difficulty
function createPuzzle(
  solution: number[][],
  difficulty: SudokuDifficulty
): number[][] {
  const puzzle = copyGrid(solution);

  // Difficulty determines how many cells to remove
  const cellsToRemove: Record<SudokuDifficulty, number> = {
    easy: 35, // ~43% filled
    medium: 45, // ~44% filled
    hard: 55, // ~32% filled
  };

  const removeCount = cellsToRemove[difficulty];
  let removed = 0;

  // Create list of all cell positions
  const positions: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 9; j++) {
      positions.push([i, j]);
    }
  }

  // Shuffle positions
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }

  // Remove numbers
  for (const [row, col] of positions) {
    if (removed >= removeCount) break;

    puzzle[row][col] = 0;

    // In a more sophisticated version, we'd check if puzzle still has unique solution
    // For now, we just remove cells randomly
    removed++;
  }

  return puzzle;
}

/**
 * Generate a new Sudoku puzzle
 */
export function generateSudokuPuzzle(
  difficulty: SudokuDifficulty
): SudokuPuzzle {
  const solution = generateCompleteGrid();
  const puzzle = createPuzzle(solution, difficulty);

  return {
    puzzle,
    solution,
    difficulty,
  };
}

/**
 * Check if the current grid is completely filled and correct
 */
export function isPuzzleComplete(
  currentGrid: number[][],
  solution: number[][]
): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (currentGrid[row][col] !== solution[row][col]) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Check if all cells are filled (not necessarily correct)
 */
export function isPuzzleFilled(grid: number[][]): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Get a hint for the puzzle - finds first empty cell and returns its solution
 */
export function getHint(
  currentGrid: number[][],
  solution: number[][]
): { row: number; col: number; value: number } | null {
  // Find first empty cell
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (currentGrid[row][col] === 0) {
        return {
          row,
          col,
          value: solution[row][col],
        };
      }
    }
  }
  return null;
}

/**
 * Count errors in the current grid
 */
export function countErrors(
  currentGrid: number[][],
  solution: number[][]
): number {
  let errors = 0;
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (
        currentGrid[row][col] !== 0 &&
        currentGrid[row][col] !== solution[row][col]
      ) {
        errors++;
      }
    }
  }
  return errors;
}

/**
 * Check if a specific cell has an error
 */
export function isCellError(
  currentGrid: number[][],
  solution: number[][],
  row: number,
  col: number
): boolean {
  return (
    currentGrid[row][col] !== 0 && currentGrid[row][col] !== solution[row][col]
  );
}

/**
 * Get all possible valid numbers for a cell based on current grid state
 */
export function getPossibleNumbers(
  grid: number[][],
  row: number,
  col: number
): number[] {
  if (grid[row][col] !== 0) return [];

  const possible: number[] = [];
  for (let num = 1; num <= 9; num++) {
    if (isValidMove(grid, row, col, num)) {
      possible.push(num);
    }
  }
  return possible;
}

/**
 * Calculate completion percentage
 */
export function getCompletionPercentage(
  currentGrid: number[][],
  puzzle: number[][]
): number {
  let filled = 0;
  let total = 0;

  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (puzzle[row][col] === 0) {
        total++;
        if (currentGrid[row][col] !== 0) {
          filled++;
        }
      }
    }
  }

  return total === 0 ? 100 : Math.round((filled / total) * 100);
}
