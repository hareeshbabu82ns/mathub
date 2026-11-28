import prisma from "@/server/db";
import { error, handle, json, requireGrownup } from "@/server/http";

const MAX_BYTES = 2 * 1024 * 1024; // client downsizes before upload; this is a safety cap
const TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Upload a pasted/dropped picture for a custom question. multipart: file, width?, height? */
export const POST = handle("upload image", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob)) return error("No image provided", 400);
  if (!TYPES.has(file.type)) return error("Only PNG, JPEG, WebP or GIF images are supported", 415);
  if (file.size > MAX_BYTES) return error("Image too large (max 2 MB)", 413);
  const num = (k: string) => {
    const n = Number(form?.get(k));
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };
  const row = await prisma.image.create({
    data: {
      mime: file.type,
      data: new Uint8Array(await file.arrayBuffer()),
      size: file.size,
      width: num("width"),
      height: num("height"),
    },
    select: { id: true, mime: true, width: true, height: true, size: true },
  });
  return json({ ...row, url: `/api/images/${row.id}` }, 201);
});
