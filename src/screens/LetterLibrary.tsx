import { Link, useSearchParams } from "@/lib/router";
import { Plus } from "lucide-react";
import { ParentGate } from "../components/kid/ParentGate";
import { PageHeader } from "../components/kid/PageHeader";
import { useTracingLetters } from "../api/writing";
import { SCRIPTS, scriptInfo, type ScriptId } from "../lib/tracing/types";
import { cssFontFor } from "../lib/tracing/ui";

export default function LetterLibrary() {
  return (
    <ParentGate>
      <Library />
    </ParentGate>
  );
}

function Library() {
  const [params, setParams] = useSearchParams();
  const script = (params.get("script") as ScriptId) || "en-lower";
  const { data, isLoading } = useTracingLetters(script);
  return (
    <div className="space-y-4">
      <PageHeader title="Letter paths" emoji="🖍️" back="/grownups?tab=writing" />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4">
        {SCRIPTS.map((s) => (
          <button key={s.id} onClick={() => setParams({ script: s.id })} className={`shrink-0 rounded-full border-2 px-3 py-1 font-semibold ${script === s.id ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
            {s.short} <span className="text-xs opacity-80">{s.label.split(" (")[0]}</span>
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Tap a letter to adjust its stroke order and path. {scriptInfo(script).font !== "latin" && "Telugu and Hindi letters start with paths traced automatically from the font. Check and fix the stroke order your kids learn at school."}
      </p>
      {isLoading ? (
        <div className="card-kid animate-pulse">Loading…</div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
          {(data ?? []).map((l) => (
            <Link key={l.key} to={`/grownups/letters/edit?key=${encodeURIComponent(l.key)}`} className="btn-ghost relative flex aspect-square flex-col items-center justify-center">
              <span className="text-4xl leading-none" style={{ fontFamily: cssFontFor(script) }}>
                {l.char}
              </span>
              <span className="absolute right-1 top-1 text-xs" title={l.custom ? "Custom letter" : l.overridden ? "Edited" : !l.strokes ? "Auto paths" : "Built in"}>
                {l.custom ? "✨" : l.overridden ? "✏️" : !l.strokes ? "🤖" : ""}
              </span>
            </Link>
          ))}
          <Link to={`/grownups/letters/edit?script=${script}`} className="btn-primary flex aspect-square flex-col items-center justify-center text-sm">
            <Plus className="h-6 w-6" />
            New
          </Link>
        </div>
      )}
      <p className="text-xs text-muted-foreground">✏️ edited · ✨ custom · 🤖 auto paths from the font</p>
    </div>
  );
}
