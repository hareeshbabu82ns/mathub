import { Link } from "react-router-dom";
import type { GameDefinition } from "../../games/types";
import type { BestRecord } from "../../lib/best-scores";

export function GameTile({ game, best, size = "md" }: { game: GameDefinition; best?: BestRecord; size?: "md" | "lg" }) {
  return (
    <Link
      to={game.href ?? `/play/${game.id}`}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border-b-[6px] border-black/20 bg-gradient-to-br ${game.tint} p-4 text-white shadow-md transition active:translate-y-1 active:border-b-2 ${
        size === "lg" ? "min-h-[10rem]" : "min-h-[8.5rem]"
      }`}
    >
      <span className={`absolute -right-2 -top-2 opacity-90 drop-shadow transition-transform group-hover:scale-110 group-active:rotate-12 ${size === "lg" ? "text-7xl" : "text-5xl"}`}>
        {game.emoji}
      </span>
      <div className="mt-auto">
        <div className={`font-bold leading-tight drop-shadow ${size === "lg" ? "text-2xl" : "text-lg"}`}>{game.title}</div>
        <div className="text-sm opacity-90 leading-snug">{game.tagline}</div>
      </div>
      {best && best.stars > 0 && (
        <div className="absolute left-3 top-3 rounded-full bg-black/20 px-2 text-sm">{"⭐".repeat(best.stars)}</div>
      )}
    </Link>
  );
}
