import prisma from "@/server/db";
import { error, handle, noContent, requireGrownup, type RouteCtx } from "@/server/http";

export const GET = handle("fetch image", async (_req: Request, { params }: RouteCtx) => {
  const { id } = await params;
  const img = await prisma.image.findUnique({ where: { id } });
  if (!img) return error("Image not found", 404);
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Content-Length": String(img.size),
      // Images are immutable: a new paste always creates a new id.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
});

export const DELETE = handle("delete image", async (_req: Request, { params }: RouteCtx) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { id } = await params;
  await prisma.image.delete({ where: { id } });
  return noContent();
});
