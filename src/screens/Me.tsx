import { useMemo } from "react";
import { Link } from "@/lib/router";
import { useTests } from "../api/tests";
import { useKid } from "../lib/profile-context";
import { getBestScores } from "../lib/best-scores";
import { GAMES } from "../games/registry";
import { gradeLabel } from "../lib/kid";
import { TestHistoryList } from "../components/kid/TestHistoryList";

export default function Me() {
  const { profile, isGuest } = useKid();
  const { data: tests, isLoading } = useTests(undefined, isGuest ? "__none__" : profile?.id);
  const best = useMemo(() => (profile ? getBestScores(profile.id) : {}), [profile]);

  const stats = useMemo(() => {
    const done = (tests ?? []).filter((t) => t.summary);
    const q = done.reduce((n, t) => n + (t.summary?.totalQuestions ?? 0), 0);
    const c = done.reduce((n, t) => n + (t.summary?.correctAnswers ?? 0), 0);
    return { tests: done.length, questions: q, correct: c, pct: q ? Math.round((c / q) * 100) : 0 };
  }, [tests]);

  const played = GAMES.filter((g) => best[g.id]);
  const totalStars = played.reduce((n, g) => n + best[g.id].stars, 0);

  return (
    <div className="space-y-6">
      <section className="card-kid flex items-center gap-4">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-soft text-5xl">{profile?.avatar}</span>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{profile?.name}</h1>
          <p className="text-muted-foreground">{profile && gradeLabel(profile.grade)}</p>
        </div>
        <Link to="/profiles" className="btn-ghost px-3 py-2 text-sm">Switch</Link>
      </section>

      <section className="grid grid-cols-3 gap-3 text-center">
        {[
          { n: stats.tests, l: "tests", e: "📝" },
          { n: stats.correct, l: "right answers", e: "✅" },
          { n: totalStars, l: "game stars", e: "⭐" },
        ].map((s) => (
          <div key={s.l} className="card-kid px-2 py-3">
            <div className="text-2xl">{s.e}</div>
            <div className="text-3xl font-bold tabular-nums text-primary">{s.n}</div>
            <div className="text-xs text-muted-foreground">{s.l}</div>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">🎮 My best games</h2>
        {played.length === 0 ? (
          <div className="card-kid text-center text-muted-foreground">Play a game to see your best scores here!</div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {played.map((g) => (
              <Link key={g.id} to={`/play/${g.id}`} className="flex items-center gap-2 rounded-2xl border-2 bg-card p-2">
                <span className="text-3xl">{g.emoji}</span>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{g.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {best[g.id].score} {g.scoreLabel}
                    {best[g.id].stars > 0 && ` · ${"⭐".repeat(best[g.id].stars)}`}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">📈 My tests {stats.tests > 0 && <span className="text-base font-semibold text-muted-foreground">· {stats.pct}% right</span>}</h2>
        {isGuest ? (
          <div className="card-kid text-muted-foreground">Test history is saved when MathHub is online.</div>
        ) : isLoading ? (
          <div className="card-kid animate-pulse text-muted-foreground">Loading…</div>
        ) : (
          <TestHistoryList tests={(tests ?? []).slice(0, 20)} />
        )}
      </section>
    </div>
  );
}
