import { Suspense, useEffect, useRef, useState } from "react";
import { Link } from "@/lib/router";
import { X } from "lucide-react";
import type { GameDefinition, GameResult } from "./types";
import { useKid } from "../lib/profile-context";
import { useRecordGamePlay } from "../api/game-plays";
import { gradeLabel } from "../lib/kid";
import { getBestScores, recordPlay } from "../lib/best-scores";
import { sfx } from "../lib/sfx";
import { Confetti } from "../components/kid/Confetti";
import { Stars } from "../components/kid/Stars";
import { ScratchSheetButton } from "../components/kid/ScratchPad";

type Phase = "intro" | "countdown" | "play" | "done";

/**
 * Wraps every mini game with the same flow:
 * intro (how to play + level) → 3-2-1 → game → results.
 */
export function GameShell({ game }: { game: GameDefinition }) {
  const { profile, isGuest } = useKid();
  const recordGamePlay = useRecordGamePlay();
  const playStartRef = useRef(0);
  const [grade, setGrade] = useState(profile?.grade ?? 2);
  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<GameResult | null>(null);
  const [newBest, setNewBest] = useState(false);

  const best = profile ? getBestScores(profile.id)[game.id] : undefined;
  const Game = game.component!;

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      playStartRef.current = Date.now();
      setPhase("play");
      return;
    }
    sfx.note(count);
    const t = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, count]);

  const start = () => {
    setCount(3);
    setResult(null);
    setRound((r) => r + 1);
    setPhase("countdown");
  };

  const finish = (r: GameResult) => {
    setResult(r);
    setNewBest(profile ? recordPlay(profile.id, game.id, r.score, r.stars, !game.lowerIsBetter) : false);
    if (profile && !isGuest) {
      recordGamePlay.mutate({
        profileId: profile.id,
        gameId: game.id,
        grade,
        score: Math.round(r.score),
        stars: r.stars,
        duration: playStartRef.current ? Math.round((Date.now() - playStartRef.current) / 1000) : undefined,
      });
    }
    if (r.stars > 0) sfx.win();
    setPhase("done");
  };

  return (
    <div className="mx-auto max-w-lg md:max-w-2xl lg:max-w-3xl">
      <div className="mb-3 flex items-center gap-2">
        <Link to="/play" className="btn-ghost h-10 w-10 flex items-center justify-center" aria-label="Quit game">
          <X className="h-5 w-5" />
        </Link>
        <div className="flex-1 truncate text-lg font-bold">
          {game.emoji} {game.title}
        </div>
        {phase === "play" && game.category !== "mind" && game.id !== "slide-puzzle" && (
          <ScratchSheetButton resetKey={round} className="btn-ghost px-3 py-1.5 text-sm font-bold" />
        )}
        <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold">{gradeLabel(grade)}</span>
      </div>

      {phase === "intro" && (
        <div className="card-kid animate-slide-up text-center">
          <div className={`mx-auto mb-3 flex h-28 w-28 items-center justify-center rounded-4xl bg-linear-to-br ${game.tint} text-6xl shadow-lg animate-float`}>
            {game.emoji}
          </div>
          <h1 className="text-3xl font-bold">{game.title}</h1>
          <p className="mx-auto mt-2 max-w-xs text-lg text-muted-foreground">{game.howTo}</p>

          <div className="mt-5 flex items-center justify-center gap-3">
            <button className="btn-ghost h-12 w-12 text-2xl" onClick={() => setGrade((g) => Math.max(game.minGrade ?? 0, g - 1))} aria-label="Easier">
              −
            </button>
            <div className="min-w-36">
              <div className="text-xs uppercase tracking-wide text-muted-foreground">Level</div>
              <div className="text-xl font-bold">{gradeLabel(grade)}</div>
            </div>
            <button className="btn-ghost h-12 w-12 text-2xl" onClick={() => setGrade((g) => Math.min(game.maxGrade ?? 8, g + 1))} aria-label="Harder">
              +
            </button>
          </div>

          {best && (
            <p className="mt-4 text-sm text-muted-foreground">
              Your best: <b>{best.score} {game.scoreLabel}</b> · played {best.plays}×
            </p>
          )}

          <button onClick={start} className="btn-primary mt-6 w-full py-4 text-2xl">
            Play! ▶
          </button>
        </div>
      )}

      {phase === "countdown" && (
        <div className="flex h-[60dvh] items-center justify-center">
          <div key={count} className="animate-pop text-[9rem] font-bold text-primary">
            {count || "Go!"}
          </div>
        </div>
      )}

      {phase === "play" && (
        <Suspense fallback={<div className="py-20 text-center text-2xl animate-pulse">Loading…</div>}>
          <Game key={round} grade={grade} onFinish={finish} />
        </Suspense>
      )}

      {phase === "done" && result && (
        <>
          {result.stars >= 2 && <Confetti />}
          <div className="card-kid animate-pop text-center">
            <div className="text-6xl mb-1">{result.stars === 3 ? "🏆" : result.stars === 2 ? "🎉" : result.stars === 1 ? "👍" : "💪"}</div>
            <h2 className="text-3xl font-bold">
              {result.stars === 3 ? "Amazing!" : result.stars === 2 ? "Great job!" : result.stars === 1 ? "Nice try!" : "Keep going!"}
            </h2>
            <div className="my-4">
              <Stars count={result.stars} size="text-5xl" />
            </div>
            <div className="text-5xl font-bold text-primary tabular-nums">{result.score}</div>
            <div className="text-muted-foreground">{game.scoreLabel}</div>
            {result.detail && <p className="mt-2 font-medium">{result.detail}</p>}
            {newBest && (
              <div className="mt-3 inline-block animate-wiggle rounded-full bg-secondary px-4 py-1 font-bold text-secondary-foreground">
                🌟 New best!
              </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link to="/play" className="btn-ghost py-3 text-lg">
                More games
              </Link>
              <button onClick={start} className="btn-primary py-3 text-lg">
                Again! 🔁
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
