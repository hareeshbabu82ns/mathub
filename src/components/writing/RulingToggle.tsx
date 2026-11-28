import type { Ruling } from "../../lib/tracing/types";

export function RulingToggle({ value, onChange }: { value: Ruling; onChange: (r: Ruling) => void }) {
  return (
    <div className="flex gap-1 rounded-full bg-muted p-1" role="radiogroup" aria-label="Paper lines">
      {(["2", "4"] as const).map((r) => (
        <button
          key={r}
          role="radio"
          aria-checked={value === r}
          onClick={() => onChange(r)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${value === r ? "bg-card shadow-sm" : "text-muted-foreground"}`}
        >
          <span className="flex flex-col justify-center gap-[3px]" aria-hidden>
            {Array.from({ length: Number(r) }, (_, i) => (
              <span key={i} className={`block h-[2px] w-4 rounded ${i === (r === "4" ? 2 : 1) ? "bg-red-400" : "bg-sky-400"}`} />
            ))}
          </span>
          {r} lines
        </button>
      ))}
    </div>
  );
}
