import { Link } from "@/lib/router";
import { useKid } from "../lib/profile-context";
import { useTodayPages } from "../api/writing";
import { SCRIPTS } from "../lib/tracing/types";
import { builtinFor } from "../lib/tracing/letters";
import { cssFontFor, settingsFor, useRulingPref } from "../lib/tracing/ui";
import { RulingToggle } from "../components/writing/RulingToggle";

const TINTS: Record<string, string> = {
  "en-upper": "from-sky-400 to-indigo-500",
  "en-lower": "from-emerald-400 to-teal-500",
  te: "from-amber-400 to-orange-500",
  hi: "from-pink-400 to-rose-500",
  num: "from-violet-400 to-purple-600",
};

export default function WriteHub() {
  const { profile, isGuest } = useKid();
  const [ruling, setRuling] = useRulingPref(profile);
  const preferred = settingsFor(profile).script;
  const { data: pages, isLoading, isError } = useTodayPages(isGuest ? undefined : profile?.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-bold">✏️ Write</h1>
        <RulingToggle value={ruling} onChange={setRuling} />
      </div>

      <section>
        <h2 className="mb-2 text-xl font-bold">📅 Today&apos;s pages</h2>
        {isGuest ? (
          <div className="card-kid text-muted-foreground">Pick your profile to get daily writing pages.</div>
        ) : isLoading ? (
          <div className="card-kid animate-pulse">Loading…</div>
        ) : isError ? (
          <div className="card-kid text-muted-foreground">Daily pages need a connection. Letter tracing still works!</div>
        ) : (
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {(pages ?? []).map((p) => (
              <Link key={p.id} to={`/write/page/${encodeURIComponent(p.id)}`} className="flex items-center gap-3 rounded-2xl border-2 bg-card px-3 py-3 active:scale-[0.99]">
                <span className="text-3xl">{p.done ? "✅" : p.auto ? "🌟" : "💌"}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{p.title}</div>
                  <div className="truncate text-sm text-muted-foreground" style={{ fontFamily: cssFontFor(p.script) }}>
                    {p.rows.map((r) => r.text).join("  ·  ")}
                  </div>
                </div>
                <span className="text-sm font-semibold text-muted-foreground">{p.ruling} lines</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">🖍️ Trace letters</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6">
          {SCRIPTS.map((s) => (
            <Link
              key={s.id}
              to={`/write/trace/${s.id}`}
              className={`relative flex min-h-32 flex-col justify-between overflow-hidden rounded-3xl border-b-[6px] border-black/20 bg-linear-to-br ${TINTS[s.id]} p-4 text-white shadow-md active:translate-y-1 active:border-b-2`}
            >
              <span className="absolute -right-1 -top-3 text-6xl opacity-90 drop-shadow-sm" style={{ fontFamily: cssFontFor(s.id) }}>
                {s.short}
              </span>
              {s.id === preferred && <span className="absolute left-3 top-3 rounded-full bg-black/20 px-2 text-xs">⭐ Mine</span>}
              <div className="mt-auto">
                <div className="text-lg font-bold leading-tight drop-shadow-sm">{s.label}</div>
                <div className="text-sm opacity-90">{builtinFor(s.id).length} {s.id === "num" ? "numbers" : "letters"}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
