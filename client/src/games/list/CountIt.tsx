import type { GameProps } from "../types";
import { ChoiceRounds } from "../kit/ChoiceRounds";
import { pick, rand, shuffle } from "../../lib/kid";

const THINGS = ["🍎", "⭐", "🐟", "🌸", "🚗", "🍪", "🐞", "🎈", "🦆", "🍓"];

/** Group into ten-frames (rows of 5) so bigger counts build place-value sense. */
function Objects({ n, emoji }: { n: number; emoji: string }) {
  const frames = Array.from({ length: Math.ceil(n / 10) }, (_, f) => Math.min(10, n - f * 10));
  return (
    <div className="flex flex-wrap justify-center gap-3">
      {frames.map((size, f) => (
        <div key={f} className="grid grid-cols-5 gap-1 rounded-2xl bg-muted p-2">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className={`flex h-8 w-8 items-center justify-center text-2xl sm:h-10 sm:w-10 sm:text-3xl ${i < size ? "" : "opacity-0"}`}>
              {emoji}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function CountIt(props: GameProps) {
  return (
    <ChoiceRounds
      {...props}
      cols={3}
      makeRound={(grade) => {
        const max = [10, 15, 20, 30][Math.min(grade, 3)];
        const n = rand(grade === 0 ? 1 : 3, max);
        const opts = new Set([n]);
        while (opts.size < 3) {
          const d = n + pick([-2, -1, 1, 2]);
          if (d > 0) opts.add(d);
        }
        return {
          view: <Objects n={n} emoji={pick(THINGS)} />,
          answer: n,
          choices: shuffle([...opts]).sort((a, b) => a - b),
        };
      }}
    />
  );
}
