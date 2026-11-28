import prisma from "@/server/db";
import { error, handle, json, requireGrownup } from "@/server/http";
import { buildProgress } from "@/server/progress";

export const dynamic = "force-dynamic";

/** GET /api/progress?profileId=…&days=30 — metrics for the grown-ups dashboard. */
export const GET = handle("build progress report", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const sp = new URL(req.url).searchParams;
  const profileId = sp.get("profileId");
  if (!profileId) return error("profileId is required", 400);
  const days = Math.min(365, Math.max(7, Number(sp.get("days")) || 30));
  const tz = Number(sp.get("tz")) || 0; // client's getTimezoneOffset(), minutes
  const since = new Date(Date.now() - days * 2 * 86400_000); // 2× window for "previous period" deltas
  const [profile, tests, plays, writes] = await Promise.all([
    prisma.profile.findUnique({ where: { id: profileId } }),
    prisma.test.findMany({ where: { profileId, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
    prisma.gamePlay.findMany({ where: { profileId, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
    prisma.writingAttempt.findMany({ where: { profileId, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
  ]);
  if (!profile) return error("Profile not found", 404);
  return json(buildProgress({ profile, tests, plays, writes, days, tzOffsetMin: tz }));
});
