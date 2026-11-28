import type { GameProps } from "../types";
import { ChoiceRounds } from "../kit/ChoiceRounds";
import { pick, rand, shuffle } from "../../lib/kid";

type Rule = { label: string; next: (x: number) => number; start: () => number };

function rulesFor(grade: number): Rule[] {
  const add = (s: number, max = 20): Rule => ({ label: `+${s}`, next: (x) => x + s, start: () => rand(0, max) });
  const sub = (s: number): Rule => ({ label: `−${s}`, next: (x) => x - s, start: () => s * 5 + rand(0, 20) });
  const mul = (m: number): Rule => ({ label: `×${m}`, next: (x) => x * m, start: () => rand(1, 4) });
  if (grade === 0) return [add(1, 5)];
  if (grade === 1) return [add(1), add(2), sub(1), add(10, 10)];
  if (grade === 2) return [add(2), add(5), add(10, 50), sub(2), sub(5)];
  if (grade === 3) return [add(3), add(4), add(5), add(25, 25), sub(3), sub(10)];
  if (grade === 4) return [add(6), add(7), add(8), add(9), sub(4), mul(2)];
  return [add(11), add(12), add(15), add(25, 100), sub(7), mul(2), mul(3)];
}

export default function MissingNumber(props: GameProps) {
  return (
    <ChoiceRounds
      {...props}
      makeRound={(grade) => {
        const rule = pick(rulesFor(grade));
        const seq = [rule.start()];
        for (let i = 1; i < 5; i++) seq.push(rule.next(seq[i - 1]));
        const hole = rand(1, 4);
        const answer = seq[hole];
        const step = Math.abs(seq[1] - seq[0]) || 1;
        const opts = new Set([answer]);
        for (const d of shuffle([step, -step, 1, -1, 2, step * 2])) {
          if (opts.size >= 4) break;
          if (answer + d >= 0) opts.add(answer + d);
        }
        while (opts.size < 4) opts.add(answer + opts.size * 3);
        return {
          view: (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {seq.map((n, i) => (
                <div
                  key={i}
                  className={`flex h-16 min-w-[3.5rem] items-center justify-center rounded-2xl px-2 text-3xl font-bold tabular-nums ${
                    i === hole ? "bg-secondary text-secondary-foreground animate-wiggle" : "bg-primary-soft"
                  }`}
                >
                  {i === hole ? "?" : n}
                </div>
              ))}
            </div>
          ),
          answer,
          choices: shuffle([...opts]),
        };
      }}
    />
  );
}
