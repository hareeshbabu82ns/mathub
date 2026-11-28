import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, requireGrownup, type RouteCtx } from "@/server/http";
import { writingPageSchema } from "@/server/schemas";
import { pageById, serializePage } from "@/server/writing";

export const GET = handle("fetch writing page", async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const page = await pageById(decodeURIComponent(id));
  return page ? json(page) : error("Page not found", 404);
});

export const PUT = handle("update writing page", async (req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  const { data, res } = await parseBody(req, writingPageSchema);
  if (res) return res;
  const row = await prisma.writingPage.update({ where: { id }, data: { ...data, profileId: data.profileId || null } });
  return json(serializePage(row));
});

export const DELETE = handle("delete writing page", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  await prisma.writingPage.delete({ where: { id } });
  return noContent();
});
