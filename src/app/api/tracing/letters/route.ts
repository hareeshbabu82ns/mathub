import prisma from "@/server/db";
import { error, handle, json, noContent, parseBody, requireGrownup } from "@/server/http";
import { tracingLetterSchema } from "@/server/schemas";
import { lettersFor } from "@/server/writing";
import { findBuiltin } from "@/lib/tracing/letters";
import { letterKey } from "@/lib/tracing/types";

export const dynamic = "force-dynamic";

export const GET = handle("fetch tracing letters", async (req: Request) => {
  const script = new URL(req.url).searchParams.get("script") || undefined;
  return json(await lettersFor(script));
});

/** Save edited paths for a built-in letter, or create/update a custom letter. */
export const POST = handle("save tracing letter", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { data, res } = await parseBody(req, tracingLetterSchema);
  if (res) return res;
  const key = letterKey(data.script, data.char);
  const builtin = findBuiltin(key);
  const fields = {
    script: data.script,
    char: data.char,
    name: data.name || builtin?.name || data.char,
    strokes: data.strokes ?? undefined,
    width: data.width,
    useGlyph: data.useGlyph,
    glyph: data.glyph ?? undefined,
    instructions: data.instructions ?? undefined,
    order: data.order ?? builtin?.order ?? 1000,
    group: data.group ?? builtin?.group ?? null,
    custom: !builtin,
  };
  const row = await prisma.tracingLetter.upsert({ where: { key }, update: fields, create: { key, ...fields } });
  return json(row);
});

/** DELETE ?key=… resets a built-in letter to its default, or removes a custom letter. */
export const DELETE = handle("delete tracing letter", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const key = new URL(req.url).searchParams.get("key");
  if (!key) return error("key is required", 400);
  await prisma.tracingLetter.deleteMany({ where: { key } });
  return noContent();
});
