import prisma from "@/server/db";
import { handle, json, noContent, parseBody, requireGrownup, type RouteCtx } from "@/server/http";
import { profileSchema } from "@/server/schemas";

export const PUT = handle("update profile", async (req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  const { data, res } = await parseBody(req, profileSchema.partial());
  if (res) return res;
  return json(await prisma.profile.update({ where: { id }, data }));
});

export const DELETE = handle("delete profile", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  // Mongo has no FK enforcement: emulate onDelete: SetNull / Cascade explicitly.
  await prisma.$transaction([
    prisma.test.updateMany({ where: { profileId: id }, data: { profileId: null } }),
    prisma.gamePlay.deleteMany({ where: { profileId: id } }),
    prisma.writingAttempt.deleteMany({ where: { profileId: id } }),
    prisma.profile.delete({ where: { id } }),
  ]);
  return noContent();
});
