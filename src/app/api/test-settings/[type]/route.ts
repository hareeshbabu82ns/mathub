import { z } from "zod";
import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, type RouteCtx } from "@/server/http";

export const GET = handle("fetch test setting", async (_req: Request, { params }: RouteCtx<"type">) => {
  const { type } = await params;
  const row = await prisma.testSetting.findUnique({ where: { type } });
  return row ? json(row) : error("Test setting not found", 404);
});

export const PUT = handle("update test setting", async (req: Request, { params }: RouteCtx<"type">) => {
  const { type } = await params;
  const { data, res } = await parseBody(req, z.object({ settings: z.record(z.string(), z.any()) }));
  if (res) return res;
  return json(await prisma.testSetting.update({ where: { type }, data: { settings: data.settings } }));
});

export const DELETE = handle("delete test setting", async (_req: Request, { params }: RouteCtx<"type">) => {
  const { type } = await params;
  await prisma.testSetting.delete({ where: { type } });
  return noContent();
});
