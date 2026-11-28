import { z } from "zod";
import prisma from "@/server/db";
import { error, handle, json, parseBody, requireGrownup } from "@/server/http";
import { scriptEnum } from "@/server/schemas";

export const dynamic = "force-dynamic";

const traceSchema = z.object({
  profileId: z.string().min(1),
  script: scriptEnum,
  char: z.string().min(1).max(8),
  accuracy: z.number().int().min(0).max(100),
  stars: z.number().int().min(0).max(3),
  duration: z.number().int().min(0).max(3600).optional(),
});

const MAX_IMAGE = 3 * 1024 * 1024;

/**
 * JSON  → a traced letter.
 * multipart (profileId, pageId, date, script, duration, file) → a finished handwriting page.
 */
export const POST = handle("save writing attempt", async (req: Request) => {
  if ((req.headers.get("content-type") || "").includes("multipart/form-data")) {
    const form = await req.formData();
    const profileId = String(form.get("profileId") || "");
    const pageId = String(form.get("pageId") || "");
    const date = String(form.get("date") || "");
    const script = scriptEnum.safeParse(form.get("script"));
    const file = form.get("file");
    if (!profileId || !pageId || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !script.success) return error("Invalid page submission", 400);
    if (!(file instanceof Blob) || file.type !== "image/png" || file.size > MAX_IMAGE) return error("A PNG image (max 3 MB) is required", 400);
    const profile = await prisma.profile.findUnique({ where: { id: profileId }, select: { id: true } });
    if (!profile) return json({ skipped: true }, 202);
    const img = await prisma.image.create({ data: { mime: "image/png", data: new Uint8Array(await file.arrayBuffer()), size: file.size } });
    const duration = Number(form.get("duration"));
    const row = await prisma.writingAttempt.create({
      data: { profileId, kind: "page", pageId, date, script: script.data, imageId: img.id, stars: 3, duration: Number.isFinite(duration) ? Math.round(duration) : null },
    });
    return json(row, 201);
  }
  const { data, res } = await parseBody(req, traceSchema);
  if (res) return res;
  const profile = await prisma.profile.findUnique({ where: { id: data.profileId }, select: { id: true } });
  if (!profile) return json({ skipped: true }, 202);
  return json(await prisma.writingAttempt.create({ data: { ...data, kind: "trace" } }), 201);
});

/** GET ?profileId=…&kind=page|trace — recent attempts (grown-ups only). */
export const GET = handle("fetch writing attempts", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const sp = new URL(req.url).searchParams;
  const profileId = sp.get("profileId") || undefined;
  const kind = sp.get("kind") || undefined;
  const rows = await prisma.writingAttempt.findMany({
    where: { ...(profileId && { profileId }), ...(kind && { kind }) },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  return json(rows);
});
