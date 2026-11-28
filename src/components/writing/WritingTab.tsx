import { useState } from "react";
import { Link } from "@/lib/router";
import { Pencil, Printer, Trash2 } from "lucide-react";
import { useKid } from "../../lib/profile-context";
import { useUpdateProfile } from "../../api/profiles";
import { localDate, useDeleteWritingPage, useWritingAttempts, useWritingPages } from "../../api/writing";
import { SCRIPTS, scriptInfo, type LaneLevel } from "../../lib/tracing/types";
import { settingsFor, cssFontFor } from "../../lib/tracing/ui";
import { imageUrl } from "../../lib/images";
import type { Profile } from "../../types";
import { dailySets } from "../../lib/tracing/pages";

const LANES: { id: LaneLevel; label: string }[] = [
  { id: "wide", label: "Wide (beginner)" },
  { id: "normal", label: "Normal" },
  { id: "narrow", label: "Narrow (neat)" },
];

function KidWritingSettings({ kid }: { kid: Profile }) {
  const update = useUpdateProfile();
  const s = settingsFor(kid);
  const set = (patch: Partial<typeof s>) => update.mutate({ id: kid.id, input: { tracing: { ...s, ...patch } } });
  const sel = "rounded-xl border-2 bg-card px-2 py-1.5 text-sm font-semibold";
  return (
    <div className="flex flex-wrap items-center gap-2 py-2">
      <span className="w-28 shrink-0 truncate font-semibold">
        {kid.avatar} {kid.name}
      </span>
      <select className={sel} value={s.script} onChange={(e) => set({ script: e.target.value as typeof s.script })} aria-label="Main script">
        {SCRIPTS.map((x) => (
          <option key={x.id} value={x.id}>{x.label}</option>
        ))}
      </select>
      <select className={sel} value={s.lane} onChange={(e) => set({ lane: e.target.value as LaneLevel })} aria-label="Tracing lane width">
        {LANES.map((l) => (
          <option key={l.id} value={l.id}>{l.label}</option>
        ))}
      </select>
      <select className={sel} value={s.ruling} onChange={(e) => set({ ruling: e.target.value as "2" | "4" })} aria-label="Paper lines">
        <option value="4">4 lines</option>
        <option value="2">2 lines</option>
      </select>
      <div className="flex w-full flex-wrap items-center gap-1 pl-0 sm:pl-30">
        <span className="mr-1 text-xs font-semibold text-muted-foreground">Every day:</span>
        {SCRIPTS.map((x) => {
          const sets = dailySets(s.script, s.sets);
          const on = sets.includes(x.id);
          return (
            <button
              key={x.id}
              type="button"
              onClick={() => {
                const next = on ? sets.filter((y) => y !== x.id) : [...sets, x.id];
                if (next.length) set({ sets: next });
              }}
              className={`rounded-lg px-2 py-1 text-xs font-bold ${on ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              style={{ fontFamily: cssFontFor(x.id) }}
              aria-pressed={on}
              title={x.label}
            >
              {x.short}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function WritingTab() {
  const { profiles } = useKid();
  const from = localDate(new Date(Date.now() - 14 * 86400_000));
  const { data: pages, isLoading } = useWritingPages(from);
  const del = useDeleteWritingPage();
  const [who, setWho] = useState<string | undefined>(profiles[0]?.id);
  const { data: submissions } = useWritingAttempts(who, "page");
  const [zoom, setZoom] = useState<string | null>(null);
  const today = localDate();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Link to="/grownups/writing/new" className="btn-primary flex flex-col items-center py-4 text-center">
          <span className="text-3xl">📄</span>
          New daily page
        </Link>
        <Link to="/grownups/letters" className="btn-ghost flex flex-col items-center py-4 text-center">
          <span className="text-3xl">🖍️</span>
          Letter paths
        </Link>
      </div>

      {profiles.length > 0 && (
        <section className="card-kid">
          <h3 className="font-bold">Writing settings</h3>
          <p className="text-sm text-muted-foreground">Main script, how forgiving the tracing lane is, default paper lines, and which sets get a whole-set page every day.</p>
          <div className="divide-y">
            {profiles.map((k) => (
              <KidWritingSettings key={k.id} kid={k} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="mb-2 font-bold">Daily pages</h3>
        <p className="mb-2 text-sm text-muted-foreground">Every day each kid also gets a whole-set page for each set ticked above (every letter or number 0–9, then their tricky ones).</p>
        {isLoading ? (
          <div className="card-kid animate-pulse">Loading…</div>
        ) : !pages?.length ? (
          <div className="card-kid text-center text-muted-foreground">No pages yet.</div>
        ) : (
          <div className="space-y-2">
            {pages.map((p) => {
              const kid = profiles.find((k) => k.id === p.profileId);
              return (
                <div key={p.id} className="flex items-center gap-3 rounded-2xl border-2 bg-card px-3 py-2">
                  <div className="w-16 shrink-0 text-center">
                    <div className={`text-xs font-bold uppercase ${p.date === today ? "text-primary" : "text-muted-foreground"}`}>
                      {p.date === today ? "Today" : new Date(p.date + "T00:00").toLocaleDateString(undefined, { weekday: "short" })}
                    </div>
                    <div className="text-sm font-semibold">{new Date(p.date + "T00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{p.title}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {kid ? `${kid.avatar} ${kid.name}` : "Everyone"} · {scriptInfo(p.script).short} · {p.ruling} lines ·{" "}
                      <span style={{ fontFamily: cssFontFor(p.script) }}>{p.rows.map((r) => r.text).join(" ")}</span>
                    </div>
                  </div>
                  <Link to={`/write/print/${p.id}`} className="p-2" aria-label="Print">
                    <Printer className="h-4 w-4" />
                  </Link>
                  <Link to={`/grownups/writing/${p.id}`} className="p-2" aria-label="Edit">
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button className="p-2 text-destructive" aria-label="Delete" onClick={() => confirm(`Delete “${p.title}”?`) && del.mutate(p.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {profiles.length > 0 && (
        <section>
          <h3 className="mb-2 font-bold">Finished pages</h3>
          <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4">
            {profiles.map((p) => (
              <button key={p.id} onClick={() => setWho(p.id)} className={`shrink-0 rounded-full border-2 px-3 py-1 font-semibold ${who === p.id ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
                {p.avatar} {p.name}
              </button>
            ))}
          </div>
          {!submissions?.length ? (
            <div className="card-kid text-center text-muted-foreground">No finished pages yet.</div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {submissions.filter((s) => s.imageId).map((s) => (
                <button key={s.id} onClick={() => setZoom(s.imageId)} className="overflow-hidden rounded-2xl border-2 bg-white text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl(s.imageId!)} alt={`Handwriting page from ${s.date}`} className="h-32 w-full object-cover object-top" loading="lazy" />
                  <div className="px-2 py-1 text-xs font-semibold text-slate-600">{s.date}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3" onClick={() => setZoom(null)} role="dialog" aria-label="Handwriting page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl(zoom)} alt="Handwriting page" className="max-h-full max-w-full rounded-xl bg-white" />
        </div>
      )}
    </div>
  );
}
