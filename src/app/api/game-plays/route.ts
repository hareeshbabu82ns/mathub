import { z } from "zod";
import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";

export const dynamic = "force-dynamic";

const schema = z.object({
  profileId: z.string().min(1),
  gameId: z.string().min(1).max(40),
  grade: z.number().int().min(0).max(8),
  score: z.number().int(),
  stars: z.number().int().min(0).max(3),
  duration: z.number().int().min(0).max(24 * 3600).optional(),
});

/** Records a finished mini-game round (guest plays are not sent). */
export const POST = handle("record game play", async (req: Request) => {
  const { data, res } = await parseBody(req, schema);
  if (res) return res;
  const exists = await prisma.profile.findUnique({ where: { id: data.profileId }, select: { id: true } });
  if (!exists) return json({ skipped: true }, 202);
  const row = await prisma.gamePlay.create({ data });
  return json(row, 201);
});

export const GET = handle("fetch game plays", async (req: Request) => {
  const profileId = new URL(req.url).searchParams.get("profileId") || undefined;
  const rows = await prisma.gamePlay.findMany({
    where: profileId ? { profileId } : {},
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return json(rows);
});
