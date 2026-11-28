import { useMemo } from "react";
import { useSearchParams } from "@/lib/router";
import { useKid } from "../lib/profile-context";
import { gamesForGrade } from "../games/registry";
import { CATEGORIES, CATEGORY_ORDER } from "../games/categories";
import type { GameCategory } from "../games/types";
import { getBestScores } from "../lib/best-scores";
import { GameTile } from "../components/kid/GameTile";

export default function Games() {
  const { profile } = useKid();
  const [params, setParams] = useSearchParams();
  const active = params.get("c") as GameCategory | null;
  const games = gamesForGrade(profile?.grade ?? 2);
  const best = useMemo(() => (profile ? getBestScores(profile.id) : {}), [profile]);
  const cats = active ? [active] : CATEGORY_ORDER;

  return (
    <div>
      <h1 className="mb-3 text-3xl font-bold">🎮 Games</h1>
      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <button
          onClick={() => setParams({})}
          className={`shrink-0 rounded-full border-2 px-4 py-2 font-semibold ${!active ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}
        >
          All
        </button>
        {CATEGORY_ORDER.map((c) => (
          <button
            key={c}
            onClick={() => setParams({ c })}
            className={`shrink-0 rounded-full border-2 px-4 py-2 font-semibold ${active === c ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}
          >
            {CATEGORIES[c].emoji} {CATEGORIES[c].label}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {cats.map((c) => {
          const list = games.filter((g) => g.category === c);
          if (!list.length) return null;
          return (
            <section key={c}>
              <h2 className="text-xl font-bold">
                {CATEGORIES[c].emoji} {CATEGORIES[c].label}
              </h2>
              <p className="mb-2 text-sm text-muted-foreground">{CATEGORIES[c].blurb}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {list.map((g) => (
                  <GameTile key={g.id} game={g} best={best[g.id]} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
