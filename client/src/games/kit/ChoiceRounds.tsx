import { useMemo, useState } from "react";
import type { GameProps } from "../types";
import { sfx } from "../../lib/sfx";
import { starsFor } from "../../lib/stars";
import { HUD } from "./HUD";

export interface Round {
  /** What the kid looks at */
  view: React.ReactNode;
  answer: string | number;
  choices: (string | number)[];
}

interface Props extends GameProps {
  makeRound: (grade: number, index: number) => Round;
  rounds?: number;
  /** Grid columns for answer buttons */
  cols?: 2 | 3 | 4;
}

/**
 * Building block for "look, then pick the right answer" games.
 * Handles round flow, feedback, scoring and finishing.
 */
export function ChoiceRounds({ grade, onFinish, makeRound, rounds = 10, cols }: Props) {
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(0);
  const [picked, setPicked] = useState<string | number | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const round = useMemo(() => makeRound(grade, index), [index, grade]);

  const choose = (c: string | number) => {
    if (picked !== null) return;
    setPicked(c);
    const ok = c === round.answer;
    if (ok) sfx.correct();
    else sfx.wrong();
    const nextRight = right + (ok ? 1 : 0);
    setRight(nextRight);
    setTimeout(
      () => {
        if (index + 1 >= rounds) {
          onFinish({
            score: nextRight,
            stars: starsFor(nextRight / rounds),
            detail: `${nextRight} of ${rounds} right`,
          });
        } else {
          setPicked(null);
          setIndex(index + 1);
        }
      },
      ok ? 650 : 1300
    );
  };

  const gridCols = cols ?? (round.choices.length === 4 ? 2 : round.choices.length);

  return (
    <div>
      <HUD score={right} scoreLabel="✅" extra={<div className="flex-1 font-semibold">Round {index + 1}/{rounds}</div>} />
      <div className="mb-1 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-all" style={{ width: `${(index / rounds) * 100}%` }} />
      </div>
      <div key={index} className="card-kid my-4 animate-pop min-h-[12rem] flex items-center justify-center">
        {round.view}
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}>
        {round.choices.map((c) => {
          const state =
            picked === null ? "" : c === round.answer ? "correct" : c === picked ? "wrong" : "dim";
          return (
            <button
              key={String(c)}
              onClick={() => choose(c)}
              className={`btn-3d py-5 text-3xl tabular-nums ${
                state === "correct"
                  ? "bg-emerald-500 text-white border-emerald-700 animate-pop"
                  : state === "wrong"
                  ? "bg-red-500 text-white border-red-700 animate-shake"
                  : state === "dim"
                  ? "bg-card border-border opacity-50"
                  : "bg-card border-border"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>
    </div>
  );
}
