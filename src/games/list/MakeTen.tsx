import { useRef, useState } from "react";
import type { GameProps } from "../types";
import { levelFor, rand, shuffle } from "../../lib/kid";
import { sfx } from "../../lib/sfx";
import { starsFor } from "../../lib/stars";
import { useGameTimer } from "../kit/useGameTimer";
import { HUD } from "../kit/HUD";

const targetFor = (g: number) => (g === 0 ? 5 : g <= 2 ? 10 : g <= 4 ? 20 : 100);

function makePair(target: number): [number, number] {
  const a = target === 100 ? rand(1, 19) * 5 : rand(0, target);
  return [a, target - a];
}

interface Tile {
  id: number;
  value: number;
}

export default function MakeTen({ grade, onFinish }: GameProps) {
  const target = targetFor(grade);
  const seconds = levelFor(grade).speedSeconds;
  const nextId = useRef(0);
  const [tiles, setTiles] = useState<Tile[]>(() =>
    shuffle(Array.from({ length: 6 }, () => makePair(target)).flat()).map((value) => ({ id: nextId.current++, value }))
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [bad, setBad] = useState<number[]>([]);
  const [score, setScore] = useState(0);

  const left = useGameTimer(seconds, () => {
    onFinish({ score, stars: starsFor(score / Math.round(seconds / 5)), detail: `Target was ${target}` });
  });

  const tap = (idx: number) => {
    if (left === 0) return;
    if (selected === null) {
      sfx.tap();
      return setSelected(idx);
    }
    if (selected === idx) return setSelected(null);
    if (tiles[selected].value + tiles[idx].value === target) {
      sfx.correct();
      setScore((s) => s + 1);
      // Replace the matched tiles with a fresh pair so the board is always solvable.
      const [a, b] = shuffle(makePair(target));
      setTiles((t) =>
        t.map((tile, i) =>
          i === selected ? { id: nextId.current++, value: a } : i === idx ? { id: nextId.current++, value: b } : tile
        )
      );
    } else {
      sfx.wrong();
      setBad([selected, idx]);
      setTimeout(() => setBad([]), 400);
    }
    setSelected(null);
  };

  return (
    <div>
      <HUD left={left} total={seconds} score={score} scoreLabel="🎯" />
      <div className="card-kid mb-4 text-center">
        <div className="text-sm font-semibold uppercase text-muted-foreground">Make</div>
        <div className="text-6xl font-bold text-primary">{target}</div>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {tiles.map((t, i) => (
          <button
            key={t.id}
            onClick={() => tap(i)}
            className={`btn-3d aspect-square text-4xl tabular-nums animate-pop ${
              selected === i
                ? "bg-secondary text-secondary-foreground border-yellow-600 -translate-y-1"
                : "bg-card border-border"
            } ${bad.includes(i) ? "animate-shake bg-red-100 dark:bg-red-900" : ""}`}
          >
            {t.value}
          </button>
        ))}
      </div>
    </div>
  );
}
