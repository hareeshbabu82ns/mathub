import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, requireGrownup, type RouteCtx } from "@/server/http";
import { customTestSchema } from "@/server/schemas";

export const GET = handle("fetch custom test", async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const row = await prisma.customTest.findUnique({ where: { id } });
  return row ? json(row) : error("Custom test not found", 404);
});

export const PUT = handle("update custom test", async (req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  const { data, res } = await parseBody(req, customTestSchema);
  if (res) return res;
  return json(await prisma.customTest.update({ where: { id }, data }));
});

export const DELETE = handle("delete custom test", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  await prisma.customTest.delete({ where: { id } });
  return noContent();
});
