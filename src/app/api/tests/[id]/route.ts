import { z } from "zod";
import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, requireGrownup, type RouteCtx } from "@/server/http";
import { serializeTest } from "@/server/serialize";

export const GET = handle("fetch test", async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const row = await prisma.test.findUnique({ where: { id } });
  if (!row) return error("Test not found", 404);
  return json(serializeTest(row));
});

const updateSchema = z.object({
  type: z.enum(["ARITHMETIC", "ABACUS", "SUDOKU", "CUSTOM"]).optional(),
  questions: z.array(z.any()).optional(),
  answers: z.array(z.any()).optional(),
  summary: z.record(z.string(), z.any()).optional().nullable(),
});

export const PUT = handle("update test", async (req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const { data, res } = await parseBody(req, updateSchema);
  if (res) return res;
  const row = await prisma.test.update({
    where: { id },
    data: {
      ...(data.type && { type: data.type }),
      ...(data.questions && { questions: data.questions }),
      ...(data.answers && { answers: data.answers }),
      ...(data.summary !== undefined && { summary: data.summary ?? undefined }),
    },
  });
  return json(serializeTest(row));
});

export const DELETE = handle("delete test", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  await prisma.test.delete({ where: { id } });
  return noContent();
});
