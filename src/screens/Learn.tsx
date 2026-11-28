import { useMemo, useState } from "react";
import { Link } from "@/lib/router";
import { useKid } from "../lib/profile-context";
import { LESSONS, lessonsForGrade } from "../learn/lessons";
import { getBestScores } from "../lib/best-scores";
import { Stars } from "../components/kid/Stars";

export default function Learn() {
  const { profile } = useKid();
  const grade = profile?.grade ?? 1;
  const [showAll, setShowAll] = useState(false);
  const list = showAll ? LESSONS : lessonsForGrade(grade);
  const best = useMemo(() => (profile ? getBestScores(profile.id) : {}), [profile]);

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold">🎓 Learn</h1>
        <button onClick={() => setShowAll((s) => !s)} className="text-sm font-semibold text-primary">
          {showAll ? "Just my level" : "Show all"}
        </button>
      </div>
      <p className="text-muted-foreground">Short lessons with pictures, then a little practice.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {list.map((l, i) => {
          const b = best[`learn-${l.id}`];
          return (
            <Link
              key={l.id}
              to={`/learn/${l.id}`}
              className={`animate-pop relative flex min-h-36 flex-col justify-end overflow-hidden rounded-3xl border-b-[6px] border-black/20 bg-linear-to-br ${l.tint} p-4 text-white shadow-md transition active:translate-y-1 active:border-b-2`}
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <span className="absolute right-2 top-1 text-5xl drop-shadow-sm">{l.emoji}</span>
              <div className="text-lg font-bold leading-tight drop-shadow-sm">{l.title}</div>
              <div className="text-sm opacity-90">{l.blurb}</div>
              {b && (
                <div className="mt-1">
                  <Stars count={b.stars} size="text-base justify-start" />
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
