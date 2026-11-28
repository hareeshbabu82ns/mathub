import { useRef, useState } from "react";
import type { GameProps } from "../types";
import { choicesFor, levelFor, makeFact } from "../../lib/kid";
import { sfx } from "../../lib/sfx";
import { starsFor } from "../../lib/stars";
import { useGameTimer } from "../kit/useGameTimer";
import { HUD } from "../kit/HUD";

const BALLOONS = ["bg-rose-400", "bg-sky-400", "bg-amber-400", "bg-emerald-400"];

export default function NumberPop({ grade, onFinish }: GameProps) {
  const seconds = levelFor(grade).speedSeconds;
  const [fact, setFact] = useState(() => makeFact(grade));
  const [choices, setChoices] = useState(() => choicesFor(fact.answer));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [popped, setPopped] = useState<number | null>(null);
  const stats = useRef({ asked: 1, right: 0 });

  const left = useGameTimer(seconds, () => {
    const goal = Math.round(seconds / 4);
    onFinish({
      score,
      stars: starsFor(score / goal),
      detail: `${stats.current.right} right out of ${stats.current.asked}`,
    });
  });

  const next = () => {
    const f = makeFact(grade);
    setFact(f);
    setChoices(choicesFor(f.answer));
    setPopped(null);
    stats.current.asked++;
  };

  const tap = (c: number) => {
    if (left === 0 || popped !== null) return;
    if (c === fact.answer) {
      sfx.correct();
      stats.current.right++;
      // streak bonus: every 5 in a row gives +1 extra
      const s = streak + 1;
      setStreak(s);
      setScore((p) => p + 1 + (s % 5 === 0 ? 1 : 0));
      setPopped(c);
      setTimeout(next, 220);
    } else {
      sfx.wrong();
      setStreak(0);
      setWrong(c);
      setTimeout(() => setWrong(null), 400);
    }
  };

  return (
    <div>
      <HUD left={left} total={seconds} score={score} />
      <div className="mb-2 h-6 text-center font-bold text-orange-500">
        {streak >= 3 && <span className="animate-pop inline-block">🔥 {streak} in a row!</span>}
      </div>
      <div key={fact.text} className="card-kid animate-pop text-center">
        <div className="text-5xl sm:text-6xl font-bold tabular-nums">{fact.text} = ?</div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-5 px-2">
        {choices.map((c, i) => (
          <button
            key={`${fact.text}-${c}`}
            onClick={() => tap(c)}
            className={`relative mx-auto flex aspect-[4/5] w-full max-w-[9rem] items-center justify-center rounded-[50%_50%_48%_48%] text-4xl font-bold text-white shadow-lg transition
              ${BALLOONS[i]} ${popped === c ? "scale-150 opacity-0 duration-200" : "animate-float"} ${wrong === c ? "animate-shake" : ""}`}
            style={{ animationDelay: `${i * 0.4}s` }}
          >
            <span className="drop-shadow">{c}</span>
            <span className="absolute -bottom-6 left-1/2 h-6 w-0.5 -translate-x-1/2 bg-muted-foreground/50" />
          </button>
        ))}
      </div>
    </div>
  );
}
