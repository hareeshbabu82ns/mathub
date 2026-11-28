import type { GameProps } from "../types";
import { ChoiceRounds } from "../kit/ChoiceRounds";
import { pick, shuffle } from "../../lib/kid";

interface LineSpec {
  min: number;
  step: number;
  ticks: number; // number of intervals
  labelEvery: number; // label every n-th tick
  decimals: number;
}

const specFor = (grade: number): LineSpec =>
  grade === 0
    ? { min: 0, step: 1, ticks: 10, labelEvery: 5, decimals: 0 }
    : grade === 1
    ? { min: 0, step: 1, ticks: 20, labelEvery: 5, decimals: 0 }
    : grade === 2
    ? { min: 0, step: 5, ticks: 10, labelEvery: 2, decimals: 0 }
    : grade <= 4
    ? { min: 0, step: 10, ticks: 10, labelEvery: 5, decimals: 0 }
    : { min: 0, step: 0.1, ticks: 10, labelEvery: 5, decimals: 1 };

function NumberLine({ spec, at }: { spec: LineSpec; at: number }) {
  const W = 320, pad = 16, y = 70;
  const x = (i: number) => pad + (i * (W - pad * 2)) / spec.ticks;
  const fmt = (i: number) => (spec.min + i * spec.step).toFixed(spec.decimals);
  return (
    <svg viewBox={`0 0 ${W} 110`} className="w-full" role="img" aria-label="number line with a frog">
      <line x1={pad} x2={W - pad} y1={y} y2={y} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      {Array.from({ length: spec.ticks + 1 }, (_, i) => {
        const big = i % spec.labelEvery === 0;
        return (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={y - (big ? 10 : 6)} y2={y + (big ? 10 : 6)} stroke="currentColor" strokeWidth={big ? 3 : 2} />
            {big && (
              <text x={x(i)} y={y + 30} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                {fmt(i)}
              </text>
            )}
          </g>
        );
      })}
      <text x={x(at)} y={y - 16} textAnchor="middle" fontSize={34}>
        🐸
      </text>
    </svg>
  );
}

export default function FrogJump(props: GameProps) {
  return (
    <ChoiceRounds
      {...props}
      cols={3}
      makeRound={(grade) => {
        const spec = specFor(grade);
        const spots = Array.from({ length: spec.ticks + 1 }, (_, i) => i).filter((i) => i % spec.labelEvery !== 0);
        const at = pick(spots);
        const fmt = (i: number) => (spec.min + i * spec.step).toFixed(spec.decimals);
        const opts = new Set([at]);
        for (const d of shuffle([-1, 1, -2, 2])) {
          if (opts.size >= 3) break;
          if (at + d >= 0 && at + d <= spec.ticks) opts.add(at + d);
        }
        return {
          view: <NumberLine spec={spec} at={at} />,
          answer: fmt(at),
          choices: [...opts].sort((a, b) => a - b).map(fmt),
        };
      }}
    />
  );
}
