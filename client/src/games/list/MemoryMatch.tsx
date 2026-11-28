import { useEffect, useState } from "react";
import type { GameProps } from "../types";
import { makeFact, rand, shuffle } from "../../lib/kid";
import { sfx } from "../../lib/sfx";

interface Card {
  id: number;
  pair: number;
  face: string;
  kind: "q" | "a";
}

const DOTS = ["", "●", "●●", "●●●", "●●\n●●", "●●●\n●●", "●●●\n●●●"];

function buildDeck(grade: number): Card[] {
  const pairs = grade === 0 ? 4 : grade <= 2 ? 6 : 8;
  const used = new Set<number>();
  const cards: Card[] = [];
  let guard = 0;
  while (used.size < pairs && guard++ < 500) {
    let q: string, a: number;
    if (grade === 0) {
      a = rand(1, 6);
      q = DOTS[a];
    } else {
      const f = makeFact(grade);
      q = f.text;
      a = f.answer;
    }
    if (used.has(a)) continue;
    used.add(a);
    const p = used.size;
    cards.push({ id: p * 2, pair: p, face: q, kind: "q" }, { id: p * 2 + 1, pair: p, face: String(a), kind: "a" });
  }
  return shuffle(cards);
}

export default function MemoryMatch({ grade, onFinish }: GameProps) {
  const [deck] = useState(() => buildDeck(grade));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const pairs = deck.length / 2;

  useEffect(() => {
    if (open.length !== 2) return;
    const [x, y] = open.map((i) => deck[i]);
    if (x.pair === y.pair) {
      sfx.correct();
      setMatched((m) => new Set(m).add(x.pair));
      setOpen([]);
    } else {
      const t = setTimeout(() => setOpen([]), 900);
      return () => clearTimeout(t);
    }
  }, [open, deck]);

  useEffect(() => {
    if (matched.size === pairs) {
      const t = setTimeout(() => {
        const ratio = moves / pairs;
        onFinish({
          score: moves,
          stars: ratio <= 1.5 ? 3 : ratio <= 2.2 ? 2 : 1,
          detail: `${pairs} pairs found`,
        });
      }, 500);
      return () => clearTimeout(t);
    }
  }, [matched, pairs, moves, onFinish]);

  const flip = (i: number) => {
    if (open.length >= 2 || open.includes(i) || matched.has(deck[i].pair)) return;
    sfx.tap();
    const next = [...open, i];
    if (next.length === 2) setMoves((m) => m + 1);
    setOpen(next);
  };

  return (
    <div>
      <div className="mb-4 flex justify-between font-semibold">
        <span>Pairs: {matched.size}/{pairs}</span>
        <span className="rounded-full bg-secondary px-3 text-secondary-foreground">Moves: {moves}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {deck.map((c, i) => {
          const shown = open.includes(i) || matched.has(c.pair);
          const done = matched.has(c.pair);
          return (
            <button
              key={c.id}
              onClick={() => flip(i)}
              className={`btn-3d aspect-[3/4] whitespace-pre-line text-xl sm:text-2xl leading-tight tabular-nums transition-all ${
                done
                  ? "bg-emerald-100 border-emerald-400 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100 scale-95"
                  : shown
                  ? c.kind === "q"
                    ? "bg-card border-primary"
                    : "bg-secondary text-secondary-foreground border-yellow-600"
                  : "bg-gradient-to-br from-violet-400 to-purple-600 border-purple-800 text-white"
              }`}
              aria-label={shown ? c.face : "hidden card"}
            >
              {shown ? <span className="animate-pop inline-block">{c.face}</span> : "?"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
