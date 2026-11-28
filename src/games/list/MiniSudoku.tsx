import { useState } from "react";
import type { GameProps } from "../types";
import { shuffle } from "../../lib/kid";
import { sfx } from "../../lib/sfx";

type Grid = number[][];
const BASE: Grid = [
  [1, 2, 3, 4],
  [3, 4, 1, 2],
  [2, 1, 4, 3],
  [4, 3, 2, 1],
];

function randomSolution(): Grid {
  const digits = shuffle([1, 2, 3, 4]);
  let g = BASE.map((r) => r.map((v) => digits[v - 1]));
  // swap rows within bands, bands, cols within stacks, stacks; maybe transpose
  const order = (shuffle([[0, 1], [2, 3]]) as number[][]).flatMap((band) => shuffle(band));
  g = order.map((r) => g[r]);
  const cols = (shuffle([[0, 1], [2, 3]]) as number[][]).flatMap((s) => shuffle(s));
  g = g.map((row) => cols.map((c) => row[c]));
  if (Math.random() < 0.5) g = g[0].map((_, c) => g.map((row) => row[c]));
  return g;
}

const ok = (g: Grid, r: number, c: number, v: number) => {
  for (let i = 0; i < 4; i++) if (g[r][i] === v || g[i][c] === v) return false;
  const br = r - (r % 2), bc = c - (c % 2);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (g[br + i][bc + j] === v) return false;
  return true;
};

function countSolutions(g: Grid, limit = 2): number {
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      if (g[r][c] === 0) {
        let n = 0;
        for (let v = 1; v <= 4 && n < limit; v++)
          if (ok(g, r, c, v)) {
            g[r][c] = v;
            n += countSolutions(g, limit - n);
            g[r][c] = 0;
          }
        return n;
      }
  return 1;
}

function makePuzzle(grade: number) {
  const solution = randomSolution();
  const puzzle = solution.map((r) => [...r]);
  const want = grade <= 1 ? 6 : grade <= 3 ? 8 : 10;
  let removed = 0;
  for (const idx of shuffle([...Array(16).keys()])) {
    if (removed >= want) break;
    const r = Math.floor(idx / 4), c = idx % 4;
    const keep = puzzle[r][c];
    puzzle[r][c] = 0;
    if (countSolutions(puzzle.map((x) => [...x])) === 1) removed++;
    else puzzle[r][c] = keep;
  }
  return { solution, puzzle };
}

export default function MiniSudoku({ grade, onFinish }: GameProps) {
  const [{ solution, puzzle }] = useState(() => makePuzzle(grade));
  const [grid, setGrid] = useState<Grid>(() => puzzle.map((r) => [...r]));
  const [sel, setSel] = useState<[number, number] | null>(() => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (puzzle[r][c] === 0) return [r, c];
    return null;
  });
  const [mistakes, setMistakes] = useState(0);
  const [bad, setBad] = useState<string | null>(null);

  const place = (v: number) => {
    if (!sel) return;
    const [r, c] = sel;
    if (grid[r][c] !== 0) return;
    if (solution[r][c] !== v) {
      sfx.wrong();
      setMistakes((m) => m + 1);
      setBad(`${r}${c}`);
      setTimeout(() => setBad(null), 400);
      return;
    }
    sfx.correct();
    const next = grid.map((row) => [...row]);
    next[r][c] = v;
    setGrid(next);
    const empty = next.flatMap((row, ri) => row.map((x, ci) => (x === 0 ? [ri, ci] : null))).filter(Boolean) as [number, number][];
    if (empty.length === 0) {
      setSel(null);
      setTimeout(
        () => onFinish({ score: mistakes, stars: mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1, detail: "Puzzle solved! 🧩" }),
        400
      );
    } else {
      setSel(empty[0]);
    }
  };

  return (
    <div>
      <div className="mb-3 flex justify-between font-semibold">
        <span>Tap a box, then a number</span>
        <span className="rounded-full bg-secondary px-3 text-secondary-foreground">❌ {mistakes}</span>
      </div>
      <div className="mx-auto grid max-w-xs grid-cols-4 overflow-hidden rounded-3xl border-4 border-primary-deep bg-card">
        {grid.map((row, r) =>
          row.map((v, c) => {
            const given = puzzle[r][c] !== 0;
            const isSel = sel?.[0] === r && sel?.[1] === c;
            return (
              <button
                key={`${r}${c}`}
                onClick={() => !given && v === 0 && setSel([r, c])}
                className={`aspect-square text-4xl font-bold transition
                  ${c === 1 ? "border-r-4 border-primary-deep" : c < 3 ? "border-r-2" : ""}
                  ${r === 1 ? "border-b-4 border-b-primary-deep" : r < 3 ? "border-b-2" : ""}
                  ${isSel ? "bg-secondary/60" : given ? "bg-muted" : "bg-card"}
                  ${given ? "" : "text-primary"}
                  ${bad === `${r}${c}` ? "animate-shake bg-red-200" : ""}`}
              >
                {v || ""}
              </button>
            );
          })
        )}
      </div>
      <div className="mx-auto mt-6 grid max-w-xs grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((v) => (
          <button key={v} onClick={() => place(v)} className="btn-primary aspect-square text-4xl">
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
