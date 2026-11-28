import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { AnswerView } from "../kid/AnswerView";
import { GRADES, gradeShort } from "../../lib/kid";
import { questionText } from "../../lib/arithmetic";
import {
  GEN_OPS,
  OP_LABEL,
  configForGrade,
  digitRange,
  generate,
  opSymbol,
  poolInfo,
  type GenConfig,
  type GenFormat,
  type Range,
  type ZeroRule,
} from "../../lib/generator";

interface Props {
  value: GenConfig;
  onChange: (cfg: GenConfig) => void;
  /** Hide the question-count control (when the caller owns it) */
  hideCount?: boolean;
  maxCount?: number;
}

const chip = (on: boolean) => `rounded-xl border-2 px-3 py-1.5 text-sm font-semibold transition ${on ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`;
const num = "w-20 rounded-xl border-2 bg-card px-2 py-1.5 text-center font-semibold tabular-nums outline-hidden focus:border-primary";

function RangeInput({ label, value, onChange }: { label: string; value: Range; onChange: (r: Range) => void }) {
  return (
    <div className="space-y-1">
      <div className="text-sm font-semibold">{label}</div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          className={num}
          value={value.min}
          aria-label={`${label} from`}
          onChange={(e) =>
            onChange({
              ...value,
              min: Math.max(0, Number(e.target.value) || 0),
            })
          }
        />
        <span className="text-muted-foreground">to</span>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          className={num}
          value={value.max}
          aria-label={`${label} to`}
          onChange={(e) =>
            onChange({
              ...value,
              max: Math.max(0, Number(e.target.value) || 0),
            })
          }
        />
        <div className="flex gap-1">
          {[1, 2, 3].map((d) => {
            const r = digitRange(d);
            const on = value.min === r.min && value.max === r.max;
            return (
              <button
                type="button"
                key={d}
                onClick={() => onChange(r)}
                className={`rounded-lg px-2 py-1 text-xs font-bold ${on ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {d}-digit
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Toggle({ on, onChange, title, hint }: { on: boolean; onChange: (v: boolean) => void; title: string; hint?: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center gap-3 rounded-xl px-1 py-1.5 text-left">
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${on ? "bg-primary" : "bg-muted"}`}>
        <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition ${on ? "translate-x-5" : ""}`} />
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}

/** Every knob for generated arithmetic questions, with a live preview. */
export function GeneratorForm({ value: cfg, onChange, hideCount, maxCount = 100 }: Props) {
  const set = (patch: Partial<GenConfig>) => onChange({ ...cfg, ...patch });
  const [seed, setSeed] = useState(0);
  const hasAddSub = cfg.ops.some((o) => o === "+" || o === "-");
  const hasMulDiv = cfg.ops.some((o) => o === "×" || o === "÷");
  const pool = useMemo(() => poolInfo(cfg), [cfg]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const preview = useMemo(() => generate({ ...cfg, count: Math.min(cfg.count, 6) }), [cfg, seed]);
  const full = useMemo(() => generate(cfg).warnings, [cfg]);

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 text-sm font-semibold">Start from a level</div>
        <div className="flex flex-wrap gap-1">
          {GRADES.slice(0, 7).map((g) => (
            <button
              type="button"
              key={g}
              onClick={() =>
                onChange({
                  ...configForGrade(g),
                  count: cfg.count,
                  choices: cfg.choices,
                  format: cfg.format,
                })
              }
              className="rounded-lg bg-muted px-2.5 py-1 text-sm font-bold"
            >
              {gradeShort(g)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-1 text-sm font-semibold">Operations</div>
        <div className="flex flex-wrap gap-2">
          {GEN_OPS.map((op) => {
            const on = cfg.ops.includes(op);
            return (
              <button
                type="button"
                key={op}
                onClick={() =>
                  set({
                    ops: on ? cfg.ops.filter((o) => o !== op) : [...cfg.ops, op],
                  })
                }
                className={chip(on)}
              >
                <span className="text-lg">{opSymbol(op)}</span> {OP_LABEL[op]}
              </button>
            );
          })}
        </div>
        {!cfg.ops.length && <p className="mt-1 text-xs text-destructive">Pick at least one.</p>}
      </div>

      <div className={`grid gap-3 ${hasAddSub && hasMulDiv ? "lg:grid-cols-2" : ""}`}>
        {hasAddSub && (
          <div className="space-y-2 rounded-2xl bg-muted/50 p-3">
            <div className="text-xs font-bold uppercase text-muted-foreground">Numbers for + and −</div>
            <RangeInput label="First number" value={cfg.a} onChange={(a) => set({ a })} />
            <RangeInput label="Second number" value={cfg.b} onChange={(b) => set({ b })} />
            {cfg.ops.includes("+") && <Toggle on={!!cfg.noCarry} onChange={(noCarry) => set({ noCarry })} title="No carrying" hint="e.g. 23 + 45, not 27 + 45" />}
            {cfg.ops.includes("-") && <Toggle on={!!cfg.noBorrow} onChange={(noBorrow) => set({ noBorrow })} title="No borrowing" hint="e.g. 58 − 23, not 52 − 28" />}
            <p className="text-xs text-muted-foreground">Take-aways never go below zero — the bigger number always comes first.</p>
          </div>
        )}

        {hasMulDiv && (
          <div className="space-y-2 rounded-2xl bg-muted/50 p-3">
            <div className="text-xs font-bold uppercase text-muted-foreground">Numbers for × and ÷</div>
            <RangeInput label={cfg.ops.includes("÷") ? "Times table / answer for ÷" : "First number"} value={cfg.ma} onChange={(ma) => set({ ma })} />
            <RangeInput label={cfg.ops.includes("÷") ? "Second number / divide by" : "Second number"} value={cfg.mb} onChange={(mb) => set({ mb })} />
            {cfg.ops.includes("÷") && <p className="text-xs text-muted-foreground">Sharing questions always come out whole (no remainders).</p>}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div className="text-sm font-semibold">Answer limits (optional)</div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="min"
            className={num}
            value={cfg.result?.min ?? ""}
            aria-label="Smallest answer"
            onChange={(e) =>
              set({
                result: {
                  ...cfg.result,
                  min: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                },
              })
            }
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="max"
            className={num}
            value={cfg.result?.max ?? ""}
            aria-label="Biggest answer"
            onChange={(e) =>
              set({
                result: {
                  ...cfg.result,
                  max: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                },
              })
            }
          />
        </div>
      </div>

      <div>
        <div className="mb-1 text-sm font-semibold">Zeros and ones</div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["none", "Avoid"],
              ["few", "A few (1 in 10)"],
              ["any", "Allow any"],
            ] as [ZeroRule, string][]
          ).map(([z, label]) => (
            <button type="button" key={z} onClick={() => set({ zero: z })} className={chip(cfg.zero === z)}>
              {label}
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Counts questions with a 0 in them, and × 1 / ÷ 1.</p>
      </div>

      <div className="rounded-2xl bg-muted/50 p-2">
        <Toggle on={cfg.noRepeat} onChange={(noRepeat) => set({ noRepeat })} title="No repeated questions" hint="3 + 5 and 5 + 3 count as the same" />
        <Toggle on={cfg.noSame} onChange={(noSame) => set({ noSame })} title="Avoid same-number questions" hint="like 4 + 4 or 7 − 7" />
        <Toggle on={cfg.spread} onChange={(spread) => set({ spread })} title="Spread the numbers out" hint="don't reuse a number while others are unused" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-semibold">Question style</div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["result", "3 + 4 = ?"],
                ["missing", "3 + ? = 7"],
                ["mixed", "Mix"],
              ] as [GenFormat, string][]
            ).map(([f, label]) => (
              <button type="button" key={f} onClick={() => set({ format: f })} className={chip(cfg.format === f)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-sm font-semibold">Answering</div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                [0, "Type it"],
                [3, "Pick of 3"],
                [4, "Pick of 4"],
              ] as [0 | 3 | 4, string][]
            ).map(([c, label]) => (
              <button type="button" key={c} onClick={() => set({ choices: c })} className={chip(cfg.choices === c)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!hideCount && (
        <label className="block">
          <span className="mb-1 flex items-baseline justify-between text-sm font-semibold">
            Questions <span className="text-lg text-primary tabular-nums">{cfg.count}</span>
          </span>
          <input
            type="range"
            min={5}
            max={maxCount}
            step={5}
            value={cfg.count}
            onChange={(e) => set({ count: Number(e.target.value) })}
            className="w-full accent-[var(--color-primary)]"
          />
        </label>
      )}

      <div className="rounded-2xl border-2 border-dashed p-3">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-sm font-bold">Preview</div>
          <button type="button" onClick={() => setSeed((s) => s + 1)} className="flex items-center gap-1 text-sm font-semibold text-primary">
            <RefreshCw className="h-4 w-4" /> Shuffle
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-6">
          {preview.questions.map((q, i) => (
            <div key={i} className="rounded-lg bg-muted px-2 py-1 text-center font-semibold tabular-nums">
              {questionText(q)}
              {!questionText(q).includes("=") && " ="}{" "}
              <span className="text-primary">
                <AnswerView value={q.result} />
              </span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {pool.unique == null
            ? "Lots of different questions possible."
            : `${pool.unique} different questions possible${pool.nice != null && pool.nice < pool.unique ? ` (${pool.nice} without 0/1 or doubles)` : ""}.`}
        </p>
        {full.map((w) => (
          <p key={w} className="mt-1 rounded-lg bg-amber-100 px-2 py-1 text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
            ⚠️ {w}
          </p>
        ))}
      </div>
    </div>
  );
}
