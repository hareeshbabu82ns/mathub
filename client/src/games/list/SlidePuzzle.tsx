import { useState } from "react";
import type { GameProps } from "../types";
import { pick } from "../../lib/kid";
import { sfx } from "../../lib/sfx";

const N = 3;
const SOLVED = [1, 2, 3, 4, 5, 6, 7, 8, 0];

const neighbors = (i: number) => {
  const r = Math.floor(i / N), c = i % N;
  return [
    r > 0 ? i - N : -1,
    r < N - 1 ? i + N : -1,
    c > 0 ? i - 1 : -1,
    c < N - 1 ? i + 1 : -1,
  ].filter((x) => x >= 0);
};

/** Shuffle with legal moves only, so the puzzle is always solvable. */
function scramble(steps: number) {
  let board = [...SOLVED];
  do {
    board = [...SOLVED];
    let blank = 8, prev = -1;
    for (let s = 0; s < steps; s++) {
      const opts = neighbors(blank).filter((n) => n !== prev);
      const n = pick(opts);
      [board[blank], board[n]] = [board[n], board[blank]];
      prev = blank;
      blank = n;
    }
  } while (board.every((v, i) => v === SOLVED[i]));
  return board;
}

export default function SlidePuzzle({ grade, onFinish }: GameProps) {
  const steps = grade <= 1 ? 12 : grade <= 3 ? 24 : 50;
  const [board, setBoard] = useState(() => scramble(steps));
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);

  const tap = (i: number) => {
    if (done) return;
    const blank = board.indexOf(0);
    if (!neighbors(blank).includes(i)) return;
    sfx.tap();
    const next = [...board];
    [next[blank], next[i]] = [next[i], next[blank]];
    setBoard(next);
    const m = moves + 1;
    setMoves(m);
    if (next.every((v, k) => v === SOLVED[k])) {
      setDone(true);
      sfx.correct();
      setTimeout(
        () => onFinish({ score: m, stars: m <= steps ? 3 : m <= steps * 2 ? 2 : 1, detail: "All in order! 🎉" }),
        600
      );
    }
  };

  const blank = board.indexOf(0);
  return (
    <div>
      <div className="mb-3 flex justify-between font-semibold">
        <span>Make 1 → 8</span>
        <span className="rounded-full bg-secondary px-3 text-secondary-foreground">Moves: {moves}</span>
      </div>
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2 rounded-3xl bg-muted p-2">
        {board.map((v, i) =>
          v === 0 ? (
            <div key="blank" className="aspect-square" />
          ) : (
            <button
              key={v}
              onClick={() => tap(i)}
              className={`btn-3d aspect-square text-4xl ${
                v === SOLVED[i] ? "bg-emerald-400 text-white border-emerald-600" : "bg-card border-border"
              } ${neighbors(blank).includes(i) ? "ring-2 ring-primary/40" : ""}`}
            >
              {v}
            </button>
          )
        )}
      </div>
      <p className="mt-4 text-center text-sm text-muted-foreground">Green tiles are in the right spot!</p>
    </div>
  );
}
