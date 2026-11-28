import "server-only";
import type { Test } from "@prisma/client";

/** Shape the client has always received (summary omitted when null). */
export const serializeTest = (t: Test) => ({
  id: t.id,
  type: t.type,
  profileId: t.profileId,
  assignmentId: t.assignmentId ?? null,
  assignmentDate: t.assignmentDate ?? null,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
  questions: t.questions ?? [],
  answers: t.answers ?? [],
  summary: t.summary ?? undefined,
});
