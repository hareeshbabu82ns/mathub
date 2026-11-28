import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, requireGrownup, type RouteCtx } from "@/server/http";
import { assignmentSchema } from "@/server/schemas";
import { serializeAssignment } from "@/server/assignments";

export const GET = handle("fetch assignment", async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const row = await prisma.assignment.findUnique({ where: { id } });
  return row ? json(serializeAssignment(row)) : error("Assignment not found", 404);
});

export const PUT = handle("update assignment", async (req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  const { data, res } = await parseBody(req, assignmentSchema);
  if (res) return res;
  const row = await prisma.assignment.update({
    where: { id },
    data: { ...data, generator: data.generator ?? undefined, archived: data.archived ?? false },
  });
  return json(serializeAssignment(row));
});

export const DELETE = handle("delete assignment", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  await prisma.assignment.delete({ where: { id } });
  return noContent();
});
