import { Link } from "@/lib/router";
import { useMemo } from "react";
import { useKid } from "../lib/profile-context";
import { gamesForGrade } from "../games/registry";
import { CATEGORIES, CATEGORY_ORDER } from "../games/categories";
import { presetsForGrade } from "../lib/presets";
import { getBestScores } from "../lib/best-scores";
import { useCustomTests } from "../api/custom-tests";
import { GameTile } from "../components/kid/GameTile";
import { TodoList } from "../components/tests/TodoList";
import { kidQuizSettings } from "../lib/generator";
import { lessonsForGrade } from "../learn/lessons";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

/** Same pick all day, different tomorrow. */
const dayIndex = (n: number) => {
  const d = new Date();
  return (d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % n;
};

export default function Home() {
  const { profile, offline } = useKid();
  const grade = profile?.grade ?? 2;
  const games = gamesForGrade(grade).filter((g) => !g.href);
  const daily = games[dayIndex(games.length)];
  const presets = presetsForGrade(grade);
  const quick = presets[dayIndex(presets.length)];
  const lessons = lessonsForGrade(grade);
  const lesson = lessons.length ? lessons[dayIndex(lessons.length)] : undefined;
  const best = useMemo(() => (profile ? getBestScores(profile.id) : {}), [profile]);
  const { data: customTests } = useCustomTests();
  const forMe = (customTests ?? []).filter((t) => t.grade == null || t.grade === grade).slice(0, 3);

  return (
    <div className="space-y-6">
      <section className="animate-slide-up">
        <p className="text-muted-foreground">{greeting()},</p>
        <h1 className="text-3xl font-bold">
          {profile?.name ?? "friend"}! <span className="inline-block animate-wiggle">👋</span>
        </h1>
        {offline && (
          <p className="mt-2 rounded-2xl bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
            Playing offline — games work, but tests won't be saved.
          </p>
        )}
      </section>

      <TodoList />

      {/* Daily picks: one column on phones, two side by side on iPad */}
      <div className="grid gap-6 md:grid-cols-2">
        {daily && (
          <section>
            <h2 className="mb-2 text-lg font-bold">🌟 Game of the day</h2>
            <GameTile game={daily} best={best[daily.id]} size="lg" />
          </section>
        )}

        {quick && (
          <section>
            <h2 className="mb-2 text-lg font-bold">⚡ Quick test</h2>
            <Link to={`/tests/quick/${quick.id}`} className="card-kid flex items-center gap-4 active:translate-y-1 transition">
              <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${quick.tint} text-3xl`}>
                {quick.emoji}
              </span>
              <div className="flex-1">
                <div className="text-xl font-bold">{quick.title}</div>
                <div className="text-muted-foreground">{quick.blurb} · {kidQuizSettings(profile?.settings).count} questions</div>
              </div>
              <span className="text-3xl">▶️</span>
            </Link>
          </section>
        )}

        {lesson && (
          <section>
            <h2 className="mb-2 text-lg font-bold">🎓 Learn something</h2>
            <Link to={`/learn/${lesson.id}`} className="card-kid flex items-center gap-4 active:translate-y-1 transition">
              <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${lesson.tint} text-3xl`}>{lesson.emoji}</span>
              <div className="flex-1">
                <div className="text-xl font-bold">{lesson.title}</div>
                <div className="text-muted-foreground">{lesson.blurb}</div>
              </div>
              <span className="text-3xl">▶️</span>
            </Link>
          </section>
        )}

        {forMe.length > 0 && (
          <section>
            <h2 className="mb-2 text-lg font-bold">💌 From your grown-up</h2>
            <div className="space-y-2">
              {forMe.map((t) => (
                <Link key={t.id} to={`/tests/custom/${t.id}`} className="card-kid flex items-center gap-3 py-3 active:translate-y-1 transition">
                  <span className="text-4xl">{t.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="truncate text-lg font-bold">{t.title}</div>
                    <div className="text-sm text-muted-foreground">{t.questions.length} questions</div>
                  </div>
                  <span className="text-2xl">▶️</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-bold">🎮 Play</h2>
          <Link to="/play" className="font-semibold text-primary">See all →</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-6">
          {CATEGORY_ORDER.map((c) => (
            <Link key={c} to={`/play?c=${c}`} className="card-kid flex flex-col items-center gap-1 py-4 text-center active:translate-y-1 transition">
              <span className="text-4xl">{CATEGORIES[c].emoji}</span>
              <span className="font-bold">{CATEGORIES[c].label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
