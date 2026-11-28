import prisma from "@/server/db";
import { handle, json, parseBody, requireGrownup } from "@/server/http";
import { assignmentSchema } from "@/server/schemas";
import { resultsFor, serializeAssignment } from "@/server/assignments";

export const dynamic = "force-dynamic";

/** Every assignment with its finished tries (grown-ups list). */
export const GET = handle("fetch assignments", async () => {
  const rows = await prisma.assignment.findMany({ orderBy: { createdAt: "desc" } });
  const results = await resultsFor(rows.map((r) => r.id));
  return json(rows.map((r) => ({ ...serializeAssignment(r), results: results[r.id] ?? [] })));
});

export const POST = handle("create assignment", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { data, res } = await parseBody(req, assignmentSchema);
  if (res) return res;
  const row = await prisma.assignment.create({
    data: { ...data, generator: data.generator ?? undefined, archived: data.archived ?? false },
  });
  return json(serializeAssignment(row), 201);
});
