import "server-only";
import type { TracingLetter as Row } from "@prisma/client";
import prisma from "./db";
import { BUILTIN_LETTERS } from "@/lib/tracing/letters";
import { dailySets, generatePage, parseAutoPageId, type PageRow, type WritingPageData } from "@/lib/tracing/pages";
import { tracingSettings } from "@/lib/tracing/settings";
import { DEFAULT_FIT, type GlyphFit, type ScriptId, type Stroke, type TracingLetter } from "@/lib/tracing/types";

const fromRow = (r: Row, builtin?: TracingLetter): TracingLetter => ({
  key: r.key,
  script: r.script as ScriptId,
  char: r.char,
  name: r.name || builtin?.name || r.char,
  strokes: (r.strokes as Stroke[] | null) ?? null,
  width: r.width,
  useGlyph: r.useGlyph,
  glyph: { ...DEFAULT_FIT, ...((r.glyph as GlyphFit | null) ?? {}) },
  instructions: (r.instructions as string[] | null) ?? null,
  order: builtin?.order ?? r.order,
  group: builtin?.group ?? r.group ?? "My letters",
  custom: r.custom,
  overridden: !r.custom,
});

/** Built-in letters with parent overrides applied, plus custom letters. */
export async function lettersFor(script?: string): Promise<TracingLetter[]> {
  const rows = await prisma.tracingLetter.findMany({ where: script ? { script } : {} });
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const base = BUILTIN_LETTERS.filter((l) => !script || l.script === script).map((l) => {
    const r = byKey.get(l.key);
    return r ? fromRow(r, l) : l;
  });
  const custom = rows.filter((r) => r.custom).map((r) => fromRow(r));
  return [...base, ...custom].sort((a, b) => a.script.localeCompare(b.script) || a.order - b.order);
}

/** Letters with the lowest recent tracing accuracy (≥2 tries) for a kid. */
export async function weakLetters(profileId: string, script: string, limit = 3) {
  const rows = await prisma.writingAttempt.findMany({
    where: { profileId, script, kind: "trace" },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { char: true, accuracy: true },
  });
  const agg = new Map<string, { n: number; sum: number }>();
  for (const r of rows) {
    if (!r.char || r.accuracy == null) continue;
    const a = agg.get(r.char) ?? { n: 0, sum: 0 };
    a.n++;
    a.sum += r.accuracy;
    agg.set(r.char, a);
  }
  return [...agg.entries()]
    .filter(([, a]) => a.n >= 2 && a.sum / a.n < 85)
    .sort((a, b) => a[1].sum / a[1].n - b[1].sum / b[1].n)
    .slice(0, limit)
    .map(([c]) => c);
}

export const serializePage = (p: {
  id: string; date: string; profileId: string | null; title: string; script: string; ruling: string; rows: unknown; note: string | null;
}): WritingPageData => ({
  id: p.id,
  date: p.date,
  profileId: p.profileId,
  title: p.title,
  script: p.script as ScriptId,
  ruling: p.ruling === "2" ? "2" : "4",
  rows: (p.rows as PageRow[]) ?? [],
  note: p.note,
});

export async function autoPage(date: string, profileId: string, script?: ScriptId): Promise<WritingPageData> {
  return (await autoPages(date, profileId, script))[0];
}

/** The kid's whole-set pages for a day — one per chosen set (or just `only`). */
export async function autoPages(date: string, profileId: string, only?: ScriptId): Promise<WritingPageData[]> {
  const profile = await prisma.profile.findUnique({ where: { id: profileId } });
  const s = tracingSettings(profile?.tracing);
  const sets = only ? [only] : dailySets(s.script, s.sets);
  return Promise.all(
    sets.map(async (sc) => generatePage({ date, profileId, script: sc, ruling: s.ruling, weak: await weakLetters(profileId, sc), grade: profile?.grade }))
  );
}

export async function pageById(id: string): Promise<WritingPageData | null> {
  const auto = parseAutoPageId(id);
  if (auto) return autoPage(auto.date, auto.profileId, auto.script);
  const p = await prisma.writingPage.findUnique({ where: { id } });
  return p ? serializePage(p) : null;
}
