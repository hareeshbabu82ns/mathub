import prisma from "@/server/db";
import { error, handle, json } from "@/server/http";

export const dynamic = "force-dynamic";

/** GET ?profileId=…&script=… → { [char]: bestStars } for the letter grid. */
export const GET = handle("fetch letter stars", async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const profileId = sp.get("profileId");
  const script = sp.get("script");
  if (!profileId || !script) return error("profileId and script are required", 400);
  const rows = await prisma.writingAttempt.findMany({ where: { profileId, script, kind: "trace" }, select: { char: true, stars: true } });
  const best: Record<string, number> = {};
  for (const r of rows) if (r.char) best[r.char] = Math.max(best[r.char] ?? 0, r.stars);
  return json(best);
});
