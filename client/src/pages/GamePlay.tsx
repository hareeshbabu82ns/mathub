import { Navigate, useParams } from "react-router-dom";
import { getGame } from "../games/registry";
import { GameShell } from "../games/GameShell";

export default function GamePlay() {
  const { gameId } = useParams();
  const game = getGame(gameId);
  if (!game) return <Navigate to="/play" replace />;
  if (game.href) return <Navigate to={game.href} replace />;
  return <GameShell key={game.id} game={game} />;
}
