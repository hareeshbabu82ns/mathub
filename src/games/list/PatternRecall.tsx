import { useEffect, useState } from "react";
import type { GameProps } from "../types";
import { rand } from "../../lib/kid";
import { sfx } from "../../lib/sfx";

const PADS = [
  { color: "bg-rose-400 border-rose-600", lit: "bg-rose-200", emoji: "🍓" },
  { color: "bg-sky-400 border-sky-600", lit: "bg-sky-200", emoji: "🐳" },
  { color: "bg-amber-400 border-amber-600", lit: "bg-amber-100", emoji: "🌞" },
  { color: "bg-emerald-400 border-emerald-600", lit: "bg-emerald-200", emoji: "🐸" },
  { color: "bg-violet-400 border-violet-600", lit: "bg-violet-200", emoji: "🍇" },
  { color: "bg-orange-400 border-orange-600", lit: "bg-orange-200", emoji: "🦊" },
];

type Phase = "show" | "input" | "oops";

export default function PatternRecall({ grade, onFinish }: GameProps) {
  const padCount = grade <= 2 ? 4 : 6;
  const speed = grade <= 1 ? 650 : grade <= 4 ? 520 : 420;
  const [seq, setSeq] = useState<number[]>(() => [rand(0, padCount - 1), rand(0, padCount - 1)]);
  const [phase, setPhase] = useState<Phase>("show");
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);

  // Play the sequence
  useEffect(() => {
    if (phase !== "show") return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    seq.forEach((p, i) => {
      timers.push(setTimeout(() => { setLit(p); sfx.note(p); }, 600 + i * speed));
      timers.push(setTimeout(() => setLit(null), 600 + i * speed + speed * 0.6));
    });
    timers.push(setTimeout(() => { setPos(0); setPhase("input"); }, 600 + seq.length * speed));
    return () => timers.forEach(clearTimeout);
  }, [phase, seq, speed]);

  const tap = (p: number) => {
    if (phase !== "input") return;
    setLit(p);
    setTimeout(() => setLit((l) => (l === p ? null : l)), 200);
    if (seq[pos] !== p) {
      sfx.wrong();
      setPhase("oops");
      const best = seq.length - 1;
      const thresholds = grade <= 1 ? [2, 4, 6] : [3, 5, 7];
      setTimeout(
        () =>
          onFinish({
            score: best,
            stars: thresholds.filter((t) => best >= t).length,
            detail: `You remembered ${best} in a row`,
          }),
        900
      );
      return;
    }
    sfx.note(p);
    if (pos + 1 === seq.length) {
      setPhase("show");
      setSeq((s) => [...s, rand(0, padCount - 1)]);
    } else {
      setPos(pos + 1);
    }
  };

  return (
    <div>
      <div className="mb-4 text-center">
        <div className="text-lg font-semibold">
          {phase === "show" ? "👀 Watch…" : phase === "input" ? "👆 Your turn!" : "😮 Oops!"}
        </div>
        <div className="text-muted-foreground">Length: {seq.length}</div>
      </div>
      <div className={`mx-auto grid max-w-sm gap-4 ${padCount === 4 ? "grid-cols-2" : "grid-cols-3"}`}>
        {PADS.slice(0, padCount).map((pad, i) => (
          <button
            key={i}
            onClick={() => tap(i)}
            disabled={phase !== "input"}
            className={`btn-3d aspect-square text-5xl disabled:opacity-100 ${lit === i ? `${pad.lit} scale-105` : pad.color} ${
              phase === "oops" && seq[pos] === i ? "animate-wiggle" : ""
            }`}
          >
            {pad.emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
