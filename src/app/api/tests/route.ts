import { z } from "zod";
import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";
import { serializeTest } from "@/server/serialize";

export const dynamic = "force-dynamic";

export const GET = handle("fetch tests", async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const type = sp.get("type") || undefined;
  const profileId = sp.get("profileId") || undefined;
  const rows = await prisma.test.findMany({
    where: { ...(type && { type }), ...(profileId && { profileId }) },
    orderBy: { createdAt: "desc" },
  });
  return json(rows.map(serializeTest));
});

const createSchema = z.object({
  type: z.enum(["ARITHMETIC", "ABACUS", "SUDOKU", "CUSTOM"]),
  questions: z.array(z.any()),
  answers: z.array(z.any()).optional(),
  summary: z.record(z.string(), z.any()).optional().nullable(),
  profileId: z.string().optional().nullable(),
  assignmentId: z.string().optional().nullable(),
  assignmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
});

export const POST = handle("create test", async (req: Request) => {
  const { data, res } = await parseBody(req, createSchema);
  if (res) return res;
  // Guest / unknown profiles are stored without an owner.
  const owner = data.profileId ? await prisma.profile.findUnique({ where: { id: data.profileId }, select: { id: true } }) : null;
  const row = await prisma.test.create({
    data: {
      type: data.type,
      questions: data.questions,
      answers: data.answers ?? [],
      summary: data.summary ?? undefined,
      profileId: owner?.id ?? null,
      assignmentId: data.assignmentId ?? null,
      assignmentDate: data.assignmentDate ?? null,
    },
  });
  return json(serializeTest(row), 201);
});
