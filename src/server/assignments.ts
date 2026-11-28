import "server-only";
import type { Assignment as Row } from "@prisma/client";
import prisma from "./db";
import type { Assignment, AssignmentResult, AssignmentTodo } from "@/types";
import type { GenConfig } from "@/lib/generator";

export const serializeAssignment = (a: Row): Assignment => ({
  id: a.id,
  title: a.title,
  emoji: a.emoji,
  note: a.note,
  source: a.source === "custom" ? "custom" : "generated",
  customTestId: a.customTestId,
  generator: (a.generator as GenConfig | null) ?? null,
  profileIds: a.profileIds,
  startDate: a.startDate,
  dueDate: a.dueDate,
  repeatDays: a.repeatDays,
  timeLimit: a.timeLimit,
  archived: a.archived,
  createdAt: a.createdAt.toISOString(),
  updatedAt: a.updatedAt.toISOString(),
});

/** Day of week (0 = Sunday) for a YYYY-MM-DD date. */
export const weekday = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getUTCDay();

/** Does a repeating assignment fall on this date? */
export const repeatsOn = (a: Pick<Assignment, "repeatDays" | "startDate" | "dueDate">, date: string) =>
  a.repeatDays.length > 0 && date >= a.startDate && (!a.dueDate || date <= a.dueDate) && a.repeatDays.includes(weekday(date));

/** What a kid still has to do on `date`. */
export async function todosFor(profileId: string, date: string): Promise<AssignmentTodo[]> {
  const rows = await prisma.assignment.findMany({
    where: { archived: false, profileIds: { has: profileId }, startDate: { lte: date } },
    orderBy: { createdAt: "asc" },
  });
  if (!rows.length) return [];
  const done = await prisma.test.findMany({
    where: { profileId, assignmentId: { in: rows.map((r) => r.id) } },
    select: { assignmentId: true, assignmentDate: true },
  });
  const customIds = rows.map((r) => r.customTestId).filter((x): x is string => !!x);
  const customs = customIds.length
    ? await prisma.customTest.findMany({ where: { id: { in: customIds } }, select: { id: true, questions: true } })
    : [];

  const out: AssignmentTodo[] = [];
  for (const row of rows) {
    const a = serializeAssignment(row);
    const repeating = a.repeatDays.length > 0;
    if (repeating) {
      if (!repeatsOn(a, date)) continue;
      if (done.some((d) => d.assignmentId === a.id && d.assignmentDate === date)) continue;
    } else if (done.some((d) => d.assignmentId === a.id)) continue;
    const custom = customs.find((c) => c.id === a.customTestId);
    if (a.source === "custom" && !custom) continue; // the manual test was deleted
    out.push({
      assignment: a,
      date,
      overdue: !repeating && !!a.dueDate && date > a.dueDate,
      questionCount: a.source === "custom" ? (Array.isArray(custom?.questions) ? custom.questions.length : null) : a.generator?.count ?? null,
    });
  }
  return out;
}

/** Finished tries for each assignment, newest first. */
export async function resultsFor(ids: string[]): Promise<Record<string, AssignmentResult[]>> {
  if (!ids.length) return {};
  const tests = await prisma.test.findMany({
    where: { assignmentId: { in: ids } },
    orderBy: { createdAt: "desc" },
    select: { assignmentId: true, assignmentDate: true, profileId: true, summary: true, createdAt: true },
  });
  const out: Record<string, AssignmentResult[]> = {};
  for (const t of tests) {
    const s = (t.summary ?? {}) as { correctAnswers?: number; totalQuestions?: number };
    (out[t.assignmentId!] ??= []).push({
      profileId: t.profileId,
      date: t.assignmentDate,
      correct: s.correctAnswers ?? 0,
      total: s.totalQuestions ?? 0,
      createdAt: t.createdAt.toISOString(),
    });
  }
  return out;
}
