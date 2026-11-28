import { useState } from "react";
import type { GameProps } from "../types";
import { levelFor, makeFact, rand } from "../../lib/kid";
import { sfx } from "../../lib/sfx";
import { starsFor } from "../../lib/stars";
import { useGameTimer } from "../kit/useGameTimer";
import { HUD } from "../kit/HUD";

interface Side {
  text: string;
  value: number;
}

function makeSide(grade: number): Side {
  const lv = levelFor(grade);
  if (grade >= 2 && Math.random() < 0.6) {
    const f = makeFact(grade);
    return { text: f.text, value: f.answer };
  }
  const n = rand(0, lv.countMax);
  return { text: String(n), value: n };
}

function makePair(grade: number): [Side, Side] {
  const a = makeSide(grade);
  let b = makeSide(grade);
  let guard = 0;
  while (a.value === b.value && guard++ < 20) b = makeSide(grade);
  if (a.value === b.value) b = { text: String(a.value + 1), value: a.value + 1 };
  return [a, b];
}

export default function BiggerSmaller({ grade, onFinish }: GameProps) {
  const seconds = Math.max(30, levelFor(grade).speedSeconds - 15);
  const [pair, setPair] = useState(() => makePair(grade));
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ side: 0 | 1; ok: boolean } | null>(null);

  const left = useGameTimer(seconds, () =>
    onFinish({ score, stars: starsFor(score / Math.round(seconds / 2.5)) })
  );

  const tap = (side: 0 | 1) => {
    if (feedback || left === 0) return;
    const ok = pair[side].value > pair[1 - side].value;
    if (ok) sfx.correct();
    else sfx.wrong();
    if (ok) setScore((s) => s + 1);
    setFeedback({ side, ok });
    setTimeout(() => {
      setFeedback(null);
      setPair(makePair(grade));
    }, ok ? 350 : 900);
  };

  const bigger = pair[0].value > pair[1].value ? 0 : 1;

  return (
    <div>
      <HUD left={left} total={seconds} score={score} />
      <p className="mb-4 text-center text-lg font-semibold text-muted-foreground">Tap the BIGGER one!</p>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        {[0, 1].map((s) => {
          const side = s as 0 | 1;
          const fb = feedback?.side === side ? (feedback.ok ? "ok" : "bad") : null;
          return (
            <button
              key={`${pair[side].text}-${side}`}
              onClick={() => tap(side)}
              style={{ order: side === 0 ? 0 : 2 }}
              className={`btn-3d animate-pop min-h-[10rem] px-2 text-3xl sm:text-4xl tabular-nums ${
                fb === "ok"
                  ? "bg-emerald-500 text-white border-emerald-700"
                  : fb === "bad"
                  ? "bg-red-500 text-white border-red-700 animate-shake"
                  : "bg-card border-border"
              }`}
            >
              {pair[side].text}
              {feedback && pair[side].text !== String(pair[side].value) && (
                <div className="mt-1 text-lg opacity-80">= {pair[side].value}</div>
              )}
            </button>
          );
        })}
        <div style={{ order: 1 }} className={`text-5xl transition-transform ${feedback ? (bigger === 1 ? "-scale-x-100" : "") : "animate-wiggle"}`}>
          🐊
        </div>
      </div>
    </div>
  );
}
