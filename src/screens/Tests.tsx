import { Link } from "@/lib/router";
import { useState } from "react";
import { useKid } from "../lib/profile-context";
import { TEST_PRESETS, presetsForGrade } from "../lib/presets";
import { useCustomTests } from "../api/custom-tests";
import { gradeShort } from "../lib/kid";
import { TodoList } from "../components/tests/TodoList";

export default function Tests() {
  const { profile } = useKid();
  const grade = profile?.grade ?? 2;
  const [showAll, setShowAll] = useState(false);
  const presets = showAll ? TEST_PRESETS : presetsForGrade(grade);
  const { data: custom, isLoading, isError } = useCustomTests();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">📝 Tests</h1>

      <TodoList />

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-xl font-bold">⚡ Quick tests</h2>
          <button onClick={() => setShowAll((s) => !s)} className="text-sm font-semibold text-primary">
            {showAll ? "Just my level" : "Show all"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {presets.map((p, i) => (
            <Link
              key={p.id}
              to={`/tests/quick/${p.id}`}
              className={`animate-pop relative flex min-h-32 flex-col justify-end overflow-hidden rounded-3xl border-b-[6px] border-black/20 bg-linear-to-br ${p.tint} p-4 text-white shadow-md transition active:translate-y-1 active:border-b-2`}
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <span className="absolute right-2 top-1 text-5xl drop-shadow-sm">{p.emoji}</span>
              <div className="text-lg font-bold leading-tight drop-shadow-sm">{p.title}</div>
              <div className="text-sm opacity-90">{p.blurb}</div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-bold">💌 From your grown-up</h2>
        {isLoading && <div className="card-kid animate-pulse text-muted-foreground">Loading…</div>}
        {isError && <div className="card-kid text-muted-foreground">Can't load these right now.</div>}
        {custom && custom.length === 0 && (
          <div className="card-kid text-center text-muted-foreground">
            <div className="text-4xl">📭</div>
            No special tests yet. Ask a grown-up to make one in the 🔒 area!
          </div>
        )}
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {custom?.map((t) => (
            <Link key={t.id} to={`/tests/custom/${t.id}`} className="card-kid flex items-center gap-3 py-3 transition active:translate-y-1">
              <span className="text-4xl">{t.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-bold">{t.title}</div>
                <div className="text-sm text-muted-foreground">
                  {t.questions.length} questions
                  {t.grade != null && ` · ${gradeShort(t.grade)}`}
                  {t.description && ` · ${t.description}`}
                </div>
              </div>
              <span className="text-2xl">▶️</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
