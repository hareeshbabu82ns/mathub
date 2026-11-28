import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { useProgress } from "../../api/progress";
import { useKid } from "../../lib/profile-context";
import { GAMES } from "../../games/registry";
import { LESSONS } from "../../learn/lessons";
import { gradeLabel } from "../../lib/kid";
import { cssFontFor } from "../../lib/tracing/ui";
import { imageUrl } from "../../lib/images";
import type { ProgressReport } from "../../types/progress";
import { AccuracyChart, ActivityChart, SkillsChart, SpeedChart, WeekdayChart } from "./charts";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

const gameName = (id: string) => {
  const g = GAMES.find((x) => x.id === id) ?? LESSONS.find((l) => `learn-${l.id}` === id);
  return g ? `${g.emoji} ${g.title}` : id;
};

function Delta({ now, prev, unit = "", invert }: { now: number | null; prev: number | null; unit?: string; invert?: boolean }) {
  if (now == null || prev == null || (prev === 0 && now === 0)) return <span className="text-xs text-muted-foreground">no earlier data</span>;
  const d = Math.round((now - prev) * 10) / 10;
  if (d === 0) return <span className="text-xs text-muted-foreground">same as before</span>;
  const good = invert ? d < 0 : d > 0;
  return (
    <span className={`text-xs font-semibold ${good ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
      {d > 0 ? "▲" : "▼"} {Math.abs(d)}
      {unit} vs previous
    </span>
  );
}

function Tile({ label, value, unit, children }: { label: string; value: string | number; unit?: string; children?: React.ReactNode }) {
  return (
    <div className="card-kid p-3">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="text-3xl font-bold tabular-nums">
        {value}
        {unit && <span className="ml-0.5 text-lg text-muted-foreground">{unit}</span>}
      </div>
      {children}
    </div>
  );
}

/** Plain-language observations a parent can act on. */
function insights(r: ProgressReport): string[] {
  const out: string[] = [];
  const { totals: t, previous: p } = r;
  const name = r.profile.name;
  const w = r.writing;
  if (!t.tests && !t.games && !w.traces && !w.pages) return [`${name} hasn't practised in the last ${r.days} days. A short 5-minute game is a great way to restart.`];
  if (r.streak >= 3) out.push(`🔥 ${name} is on a ${r.streak}-day practice streak.`);
  if (t.accuracy != null && p.accuracy != null && Math.abs(t.accuracy - p.accuracy) >= 5)
    out.push(t.accuracy > p.accuracy ? `📈 Accuracy improved from ${p.accuracy}% to ${t.accuracy}%.` : `📉 Accuracy dipped from ${p.accuracy}% to ${t.accuracy}% — maybe step the level down for a bit.`);
  const ops = r.byOperation.filter((o) => o.questions >= 5);
  if (ops.length >= 2) {
    const best = ops.reduce((a, b) => (b.accuracy > a.accuracy ? b : a));
    const worst = ops.reduce((a, b) => (b.accuracy < a.accuracy ? b : a));
    if (best.key !== worst.key && best.accuracy - worst.accuracy >= 10)
      out.push(`💪 Strongest: ${best.label} (${best.accuracy}%). Needs practice: ${worst.label} (${worst.accuracy}%).`);
  } else if (ops.length === 1 && ops[0].accuracy < 70) out.push(`🎯 ${ops[0].label} is at ${ops[0].accuracy}% — worth a few more rounds.`);
  if (t.accuracy != null && t.accuracy >= 90 && t.tests >= 3) out.push(`🚀 ${t.accuracy}% accuracy — ${name} may be ready for harder tests than ${gradeLabel(r.profile.grade)}.`);
  const top = r.missed[0];
  if (top && top.misses >= 2) out.push(`🧩 Most-missed: “${top.text}” (${top.misses} of ${top.attempts} attempts).`);
  if (w.accuracy != null && w.prevAccuracy != null && Math.abs(w.accuracy - w.prevAccuracy) >= 5)
    out.push(w.accuracy > w.prevAccuracy ? `✏️ Tracing is neater: ${w.prevAccuracy}% → ${w.accuracy}% inside the lines.` : `✏️ Tracing accuracy slipped to ${w.accuracy}% — slow, careful strokes help.`);
  if (w.tricky.length) out.push(`🖍️ Tricky letters to practise: ${w.tricky.slice(0, 4).map((l) => l.char).join(" ")}.`);
  if (w.accuracy != null && w.accuracy >= 92 && w.traces >= 10) out.push(`🎯 ${name} traces ${w.accuracy}% inside the lines. Try the narrow lane in Writing settings.`);
  if (t.activeDays && t.activeDays < Math.min(r.days, 7) / 2 && r.days >= 7) out.push(`📅 Practised on ${t.activeDays} day${t.activeDays === 1 ? "" : "s"}. Little and often beats long sessions.`);
  return out;
}

export function ProgressTab() {
  const { profiles } = useKid();
  const [who, setWho] = useState<string | undefined>(profiles[0]?.id);
  const [days, setDays] = useState(30);
  const selected = who ?? profiles[0]?.id;
  const { data, isLoading, isError } = useProgress(selected, days);
  const notes = useMemo(() => (data ? insights(data) : []), [data]);
  const [showTable, setShowTable] = useState(false);

  if (!profiles.length)
    return (
      <div className="card-kid text-center">
        <div className="text-4xl">🧒</div>
        <p className="mb-3 text-muted-foreground">Add a kid to start tracking progress.</p>
        <Link to="/profiles" className="btn-primary inline-block px-5 py-2">➕ Add a kid</Link>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* Filters: one row above the charts */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1">
          {profiles.map((p) => (
            <button key={p.id} onClick={() => setWho(p.id)} className={`shrink-0 rounded-full border-2 px-3 py-1 font-semibold ${selected === p.id ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
              {p.avatar} {p.name}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-full bg-muted p-1">
          {RANGES.map((r) => (
            <button key={r.days} onClick={() => setDays(r.days)} className={`rounded-full px-3 py-1 text-sm font-semibold ${days === r.days ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading && <div className="card-kid animate-pulse py-10 text-center">Crunching numbers…</div>}
      {isError && <div className="card-kid text-center text-destructive">Couldn&apos;t load progress. Is the server running?</div>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            <Tile label="Accuracy" value={data.totals.accuracy ?? "—"} unit={data.totals.accuracy != null ? "%" : undefined}>
              <Delta now={data.totals.accuracy} prev={data.previous.accuracy} unit=" pts" />
            </Tile>
            <Tile label="Practice time" value={data.totals.minutes} unit="min">
              <Delta now={data.totals.minutes} prev={data.previous.minutes} unit=" min" />
            </Tile>
            <Tile label="Questions" value={data.totals.questions}>
              <span className="text-xs text-muted-foreground">{data.totals.correct} correct · {data.totals.tests} tests</span>
            </Tile>
            <Tile label="Games played" value={data.totals.games}>
              <span className="text-xs text-muted-foreground">⭐ {data.totals.stars} stars earned</span>
            </Tile>
            <Tile label="Streak" value={data.streak} unit={data.streak === 1 ? "day" : "days"}>
              <span className="text-xs text-muted-foreground">{data.totals.activeDays} active days</span>
            </Tile>
            <Tile label="Level" value={gradeLabel(data.profile.grade).replace("Kindergarten", "K")}>
              <span className="text-xs text-muted-foreground">change in Kids tab</span>
            </Tile>
          </div>

          {notes.length > 0 && (
            <section className="card-kid space-y-1.5 bg-primary-soft/40">
              <h3 className="font-bold">What we noticed</h3>
              {notes.map((n) => (
                <p key={n} className="leading-snug">{n}</p>
              ))}
            </section>
          )}

          <AccuracyChart daily={data.daily} />
          <ActivityChart daily={data.daily} />
          {data.byOperation.length > 0 && <SkillsChart ops={data.byOperation} />}
          <SpeedChart daily={data.daily} />
          <WeekdayChart weekday={data.weekday} />

          <button onClick={() => setShowTable((s) => !s)} className="btn-ghost w-full py-2 text-sm">
            {showTable ? "Hide" : "Show"} daily numbers as a table
          </button>
          {showTable && (
            <div className="card-kid overflow-x-auto p-0">
              <table className="w-full text-sm tabular-nums">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    {["Date", "Tests", "Games", "Writing", "Questions", "Correct", "Accuracy", "Minutes"].map((h) => (
                      <th key={h} className="px-3 py-2 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.daily.filter((d) => d.tests || d.games || d.writing).reverse().map((d) => (
                    <tr key={d.date} className="border-t">
                      <td className="px-3 py-1.5">{d.date}</td>
                      <td className="px-3 py-1.5">{d.tests}</td>
                      <td className="px-3 py-1.5">{d.games}</td>
                      <td className="px-3 py-1.5">{d.writing}</td>
                      <td className="px-3 py-1.5">{d.questions}</td>
                      <td className="px-3 py-1.5">{d.correct}</td>
                      <td className="px-3 py-1.5">{d.accuracy == null ? "—" : `${d.accuracy}%`}</td>
                      <td className="px-3 py-1.5">{d.minutes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(data.writing.traces > 0 || data.writing.pages > 0) && (
            <section className="card-kid space-y-3">
              <h3 className="font-bold">✏️ Handwriting</h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-muted p-2">
                  <div className="text-2xl font-bold tabular-nums">{data.writing.traces}</div>
                  <div className="text-xs text-muted-foreground">letters traced</div>
                </div>
                <div className="rounded-2xl bg-muted p-2">
                  <div className="text-2xl font-bold tabular-nums">{data.writing.accuracy ?? "—"}{data.writing.accuracy != null && "%"}</div>
                  <div className="text-xs text-muted-foreground">inside the lines</div>
                  <Delta now={data.writing.accuracy} prev={data.writing.prevAccuracy} unit=" pts" />
                </div>
                <div className="rounded-2xl bg-muted p-2">
                  <div className="text-2xl font-bold tabular-nums">{data.writing.pages}</div>
                  <div className="text-xs text-muted-foreground">pages written</div>
                </div>
              </div>
              {data.writing.tricky.length > 0 && (
                <div>
                  <div className="mb-1 text-sm font-semibold">Tricky letters</div>
                  <div className="flex flex-wrap gap-2">
                    {data.writing.tricky.map((l) => (
                      <span key={l.script + l.char} className="flex items-baseline gap-1 rounded-xl border-2 px-2 py-1">
                        <span className="text-2xl" style={{ fontFamily: cssFontFor(l.script) }}>{l.char}</span>
                        <span className="text-xs tabular-nums text-muted-foreground">{l.accuracy}%</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {data.writing.top.length > 0 && (
                <div>
                  <div className="mb-1 text-sm font-semibold">Most practised</div>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
                    {data.writing.top.map((l) => (
                      <div key={l.script + l.char} className="rounded-xl border-2 py-1 text-center">
                        <div className="text-2xl leading-tight" style={{ fontFamily: cssFontFor(l.script) }}>{l.char}</div>
                        <div className="text-xs tabular-nums text-muted-foreground">{l.attempts}× · {l.accuracy}%</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {data.writing.recentPages.length > 0 && (
                <div>
                  <div className="mb-1 text-sm font-semibold">Recent pages</div>
                  <div className="grid grid-cols-3 gap-2">
                    {data.writing.recentPages.map((p) => (
                      <a key={p.id} href={imageUrl(p.imageId)} target="_blank" rel="noreferrer" className="overflow-hidden rounded-xl border-2 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imageUrl(p.imageId)} alt={`Handwriting page ${p.date ?? ""}`} className="h-24 w-full object-cover object-top" loading="lazy" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {data.missed.length > 0 && (
            <section className="card-kid">
              <h3 className="font-bold">Most-missed questions</h3>
              <p className="mb-2 text-sm text-muted-foreground">Great candidates for a manual practice test</p>
              <ul className="divide-y">
                {data.missed.map((m) => (
                  <li key={m.text} className="flex items-center gap-3 py-1.5">
                    <span className="flex-1 truncate font-semibold">{m.text}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      missed {m.misses}/{m.attempts}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.byTest.length > 0 && (
            <section className="card-kid">
              <h3 className="mb-2 font-bold">Tests taken</h3>
              <ul className="divide-y">
                {data.byTest.map((t) => (
                  <li key={t.title} className="flex items-center gap-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate font-semibold">{t.title}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{t.attempts}×</span>
                    <span className="shrink-0 text-right text-sm tabular-nums">avg {t.avgAccuracy}% · best {t.bestAccuracy}%</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.games.length > 0 && (
            <section className="card-kid">
              <h3 className="mb-2 font-bold">Mini-games</h3>
              <ul className="divide-y">
                {data.games.map((g) => (
                  <li key={g.gameId} className="flex items-center gap-3 py-1.5">
                    <span className="min-w-0 flex-1 truncate font-semibold">{gameName(g.gameId)}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">{g.plays} plays</span>
                    <span className="shrink-0 text-right text-sm tabular-nums">best {g.best} · ⭐ {g.avgStars}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.recent.length > 0 && (
            <section className="card-kid">
              <h3 className="mb-2 font-bold">Recent tests</h3>
              <ul className="divide-y">
                {data.recent.map((t) => (
                  <li key={t.id}>
                    <Link to={`/history/${t.id}`} className="flex items-center gap-3 py-1.5">
                      <span className="min-w-0 flex-1 truncate font-semibold">{t.title}</span>
                      <span className="text-xs text-muted-foreground">{new Date(t.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                      <span className="w-14 text-right font-bold tabular-nums">{t.correct}/{t.total}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
