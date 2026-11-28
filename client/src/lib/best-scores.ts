/** Per-profile best scores for mini games, kept on this device. */
export interface BestRecord {
  score: number;
  stars: number;
  plays: number;
  lastPlayed: number;
}

const key = (profileId: string) => `mathub-best:${profileId}`;

export function getBestScores(profileId: string): Record<string, BestRecord> {
  try {
    return JSON.parse(localStorage.getItem(key(profileId)) || "{}");
  } catch {
    return {};
  }
}

/**
 * Records a play. `higherIsBetter=false` for games scored by moves/mistakes.
 * Returns true when this is a new best.
 */
export function recordPlay(
  profileId: string,
  gameId: string,
  score: number,
  stars: number,
  higherIsBetter = true
): boolean {
  const all = getBestScores(profileId);
  const prev = all[gameId];
  const isBest =
    !prev || (higherIsBetter ? score > prev.score : score < prev.score);
  all[gameId] = {
    score: isBest ? score : prev.score,
    stars: Math.max(stars, prev?.stars ?? 0),
    plays: (prev?.plays ?? 0) + 1,
    lastPlayed: Date.now(),
  };
  localStorage.setItem(key(profileId), JSON.stringify(all));
  return isBest && !!prev;
}
