import "server-only";
import type { GamePlay, Profile, Test, WritingAttempt } from "@prisma/client";
import { checkAnswer, questionText } from "@/lib/arithmetic";
import type { Answer, Question, TestSummary } from "@/types";
import type { ProgressReport, ProgressTotals } from "@/types/progress";

const OP_LABELS: Record<string, string> = {
  "+": "Addition",
  "-": "Subtraction",
  "−": "Subtraction",
  "×": "Multiplication",
  "÷": "Division",
  bond: "Number bonds",
  custom: "Written tests",
};
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pct = (c: number, n: number) => (n ? Math.round((c / n) * 100) : null);

interface Input {
  profile: Profile;
  tests: Test[];
  plays: GamePlay[];
  writes: WritingAttempt[];
  days: number;
  /** Date.getTimezoneOffset() of the viewer, minutes */
  tzOffsetMin: number;
}

export function buildProgress({ profile, tests, plays, writes, days, tzOffsetMin }: Input): ProgressReport {
  const now = Date.now();
  const start = now - days * 86400_000;
  const prevStart = start - days * 86400_000;
  const local = (d: Date) => new Date(d.getTime() - tzOffsetMin * 60_000);
  const dayKey = (d: Date) => local(d).toISOString().slice(0, 10);

  const summaryOf = (t: Test) => (t.summary ?? null) as TestSummary | null;
  const inWindow = <T extends { createdAt: Date }>(rows: T[], from: number, to: number) =>
    rows.filter((r) => r.createdAt.getTime() >= from && r.createdAt.getTime() < to);

  const totalsFor = (ts: Test[], ps: GamePlay[], ws: WritingAttempt[] = []): ProgressTotals => {
    let questions = 0, correct = 0, seconds = 0;
    const active = new Set<string>();
    for (const t of ts) {
      const s = summaryOf(t);
      if (!s) continue;
      questions += s.totalQuestions ?? 0;
      correct += s.correctAnswers ?? 0;
      seconds += s.totalTime ?? 0;
      active.add(dayKey(t.createdAt));
    }
    for (const p of ps) {
      seconds += p.duration ?? 0;
      active.add(dayKey(p.createdAt));
    }
    for (const w of ws) {
      seconds += w.duration ?? 0;
      active.add(dayKey(w.createdAt));
    }
    return {
      tests: ts.filter((t) => summaryOf(t)).length,
      questions,
      correct,
      accuracy: pct(correct, questions),
      minutes: Math.round(seconds / 60),
      games: ps.length,
      stars: ps.reduce((n, p) => n + p.stars, 0),
      activeDays: active.size,
    };
  };

  const curTests = inWindow(tests, start, now + 1);
  const curPlays = inWindow(plays, start, now + 1);
  const curWrites = inWindow(writes, start, now + 1);

  // ---- daily series (every day in the window, zero-filled) ----
  const dayMap = new Map<string, { q: number; c: number; sec: number; tests: number; games: number; writing: number; testSec: number }>();
  for (let i = days - 1; i >= 0; i--) {
    dayMap.set(dayKey(new Date(now - i * 86400_000)), { q: 0, c: 0, sec: 0, tests: 0, games: 0, writing: 0, testSec: 0 });
  }
  for (const t of curTests) {
    const s = summaryOf(t);
    const d = dayMap.get(dayKey(t.createdAt));
    if (!s || !d) continue;
    d.q += s.totalQuestions ?? 0;
    d.c += s.correctAnswers ?? 0;
    d.sec += s.totalTime ?? 0;
    d.testSec += s.totalTime ?? 0;
    d.tests += 1;
  }
  for (const p of curPlays) {
    const d = dayMap.get(dayKey(p.createdAt));
    if (!d) continue;
    d.games += 1;
    d.sec += p.duration ?? 0;
  }
  for (const w of curWrites) {
    const d = dayMap.get(dayKey(w.createdAt));
    if (!d) continue;
    d.writing += 1;
    d.sec += w.duration ?? 0;
  }
  const daily = [...dayMap.entries()].map(([date, d]) => ({
    date,
    questions: d.q,
    correct: d.c,
    accuracy: pct(d.c, d.q),
    minutes: Math.round((d.sec / 60) * 10) / 10,
    tests: d.tests,
    games: d.games,
    writing: d.writing,
    secPerQuestion: d.q ? Math.round((d.testSec / d.q) * 10) / 10 : null,
  }));

  // ---- streak: consecutive active days ending today (or yesterday) ----
  const activeAll = new Set<string>([
    ...tests.filter((t) => summaryOf(t)).map((t) => dayKey(t.createdAt)),
    ...plays.map((p) => dayKey(p.createdAt)),
    ...writes.map((w) => dayKey(w.createdAt)),
  ]);
  let streak = 0;
  for (let i = 0; i < days * 2; i++) {
    const k = dayKey(new Date(now - i * 86400_000));
    if (activeAll.has(k)) streak++;
    else if (i > 0) break; // today may still be empty
  }

  // ---- per-question analysis: operations + most-missed facts ----
  const ops = new Map<string, { q: number; c: number }>();
  const missed = new Map<string, { misses: number; attempts: number }>();
  for (const t of curTests) {
    const qs = (Array.isArray(t.questions) ? t.questions : []) as unknown as Question[];
    const as = (Array.isArray(t.answers) ? t.answers : []) as unknown as Answer[];
    qs.forEach((q, i) => {
      if (!q) return;
      const given = as[i]?.value ?? "";
      const ok = checkAnswer(q, given);
      const key = OP_LABELS[q.operation] ? (q.operation === "−" ? "-" : q.operation) : "other";
      const o = ops.get(key) ?? { q: 0, c: 0 };
      o.q += 1;
      if (ok) o.c += 1;
      ops.set(key, o);
      const text = questionText(q) || (q.imageId ? "🖼️ Picture question" : "");
      if (!text) return;
      const m = missed.get(text) ?? { misses: 0, attempts: 0 };
      m.attempts += 1;
      if (!ok) m.misses += 1;
      missed.set(text, m);
    });
  }

  // ---- per test title ----
  const byTitle = new Map<string, { n: number; sum: number; best: number; last: Date }>();
  for (const t of curTests) {
    const s = summaryOf(t);
    if (!s || !s.totalQuestions) continue;
    const title = s.title || (t.type === "ARITHMETIC" ? "Math test" : t.type);
    const acc = (s.correctAnswers / s.totalQuestions) * 100;
    const b = byTitle.get(title) ?? { n: 0, sum: 0, best: 0, last: t.createdAt };
    b.n += 1;
    b.sum += acc;
    b.best = Math.max(b.best, acc);
    if (t.createdAt > b.last) b.last = t.createdAt;
    byTitle.set(title, b);
  }

  // ---- games ----
  const games = new Map<string, { plays: number; best: number; stars: number; last: Date }>();
  for (const p of curPlays) {
    const g = games.get(p.gameId) ?? { plays: 0, best: p.score, stars: 0, last: p.createdAt };
    g.plays += 1;
    g.best = Math.max(g.best, p.score);
    g.stars += p.stars;
    if (p.createdAt > g.last) g.last = p.createdAt;
    games.set(p.gameId, g);
  }

  // ---- weekday rhythm ----
  const wd = WEEKDAYS.map((day) => ({ day, minutes: 0, sessions: 0 }));
  for (const t of curTests) {
    const w = wd[local(t.createdAt).getUTCDay()];
    w.sessions += 1;
    w.minutes += (summaryOf(t)?.totalTime ?? 0) / 60;
  }
  for (const p of [...curPlays, ...curWrites]) {
    const w = wd[local(p.createdAt).getUTCDay()];
    w.sessions += 1;
    w.minutes += (p.duration ?? 0) / 60;
  }

  // ---- handwriting ----
  const traces = curWrites.filter((w) => w.kind === "trace" && w.accuracy != null);
  const prevTraces = inWindow(writes, prevStart, start).filter((w) => w.kind === "trace" && w.accuracy != null);
  const avg = (xs: WritingAttempt[]) => (xs.length ? Math.round(xs.reduce((n, x) => n + (x.accuracy ?? 0), 0) / xs.length) : null);
  const perLetter = new Map<string, { script: string; char: string; n: number; sum: number; stars: number }>();
  for (const t of traces) {
    const k = `${t.script}:${t.char}`;
    const e = perLetter.get(k) ?? { script: t.script, char: t.char ?? "", n: 0, sum: 0, stars: 0 };
    e.n++;
    e.sum += t.accuracy ?? 0;
    e.stars = Math.max(e.stars, t.stars);
    perLetter.set(k, e);
  }
  const letterRows = [...perLetter.values()].map((e) => ({ script: e.script, char: e.char, attempts: e.n, accuracy: Math.round(e.sum / e.n), stars: e.stars }));
  const writing = {
    traces: traces.length,
    accuracy: avg(traces),
    prevAccuracy: avg(prevTraces),
    pages: curWrites.filter((w) => w.kind === "page").length,
    lettersPractised: perLetter.size,
    minutes: Math.round(curWrites.reduce((n, w) => n + (w.duration ?? 0), 0) / 60),
    tricky: letterRows
      .filter((l) => l.attempts >= 2 && l.accuracy < 85)
      .sort((a, b) => a.accuracy - b.accuracy)
      .slice(0, 8)
      .map(({ script, char, attempts, accuracy }) => ({ script, char, attempts, accuracy })),
    top: [...letterRows].sort((a, b) => b.attempts - a.attempts).slice(0, 12),
    recentPages: curWrites
      .filter((w) => w.kind === "page" && w.imageId)
      .reverse()
      .slice(0, 6)
      .map((w) => ({ id: w.id, date: w.date, imageId: w.imageId! })),
  };

  return {
    profile: { id: profile.id, name: profile.name, avatar: profile.avatar, color: profile.color, grade: profile.grade },
    days,
    totals: totalsFor(curTests, curPlays, curWrites),
    previous: totalsFor(inWindow(tests, prevStart, start), inWindow(plays, prevStart, start), inWindow(writes, prevStart, start)),
    streak,
    daily,
    byOperation: [...ops.entries()]
      .map(([key, o]) => ({ key, label: OP_LABELS[key] ?? "Other", questions: o.q, correct: o.c, accuracy: pct(o.c, o.q) ?? 0 }))
      .sort((a, b) => b.questions - a.questions),
    byTest: [...byTitle.entries()]
      .map(([title, b]) => ({ title, attempts: b.n, avgAccuracy: Math.round(b.sum / b.n), bestAccuracy: Math.round(b.best), lastAt: b.last.toISOString() }))
      .sort((a, b) => b.attempts - a.attempts)
      .slice(0, 12),
    games: [...games.entries()]
      .map(([gameId, g]) => ({ gameId, plays: g.plays, best: g.best, avgStars: Math.round((g.stars / g.plays) * 10) / 10, lastAt: g.last.toISOString() }))
      .sort((a, b) => b.plays - a.plays),
    missed: [...missed.entries()]
      .filter(([, m]) => m.misses > 0)
      .map(([text, m]) => ({ text, ...m }))
      .sort((a, b) => b.misses - a.misses || b.attempts - a.attempts)
      .slice(0, 10),
    weekday: wd.map((w) => ({ ...w, minutes: Math.round(w.minutes) })),
    recent: [...curTests]
      .reverse()
      .filter((t) => summaryOf(t))
      .slice(0, 8)
      .map((t) => {
        const s = summaryOf(t)!;
        return { id: t.id, title: s.title || t.type, type: t.type, at: t.createdAt.toISOString(), correct: s.correctAnswers, total: s.totalQuestions };
      }),
    writing,
  };
}
