import prisma from "@/server/db";
import { error, handle, json } from "@/server/http";
import { autoPages, serializePage } from "@/server/writing";
import type { ScriptId } from "@/lib/tracing/types";

export const dynamic = "force-dynamic";

/**
 * GET ?profileId=…&date=YYYY-MM-DD[&script=…] — the kid's pages for that day:
 * parent-made pages (for this kid or everyone) plus a whole-set page per chosen script.
 */
export const GET = handle("fetch today's writing", async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const profileId = sp.get("profileId");
  const date = sp.get("date");
  if (!profileId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return error("profileId and date are required", 400);
  const script = (sp.get("script") || undefined) as ScriptId | undefined;
  const [pages, done] = await Promise.all([
    prisma.writingPage.findMany({ where: { date, OR: [{ profileId: null }, { profileId }] }, orderBy: { createdAt: "asc" } }),
    prisma.writingAttempt.findMany({ where: { profileId, kind: "page", date }, select: { pageId: true, imageId: true, createdAt: true } }),
  ]);
  const auto = await autoPages(date, profileId, script);
  const all = [...pages.map(serializePage), ...auto];
  return json(
    all.map((p) => {
      const d = done.find((x) => x.pageId === p.id);
      return { ...p, done: !!d, imageId: d?.imageId ?? null };
    })
  );
});
