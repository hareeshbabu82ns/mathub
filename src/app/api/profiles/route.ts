import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";
import { profileSchema } from "@/server/schemas";

export const dynamic = "force-dynamic";

export const GET = handle("fetch profiles", async () =>
  json(await prisma.profile.findMany({ orderBy: { createdAt: "asc" } }))
);

// Kids can add themselves from the "Who's playing?" screen, so this stays open.
export const POST = handle("create profile", async (req: Request) => {
  const { data, res } = await parseBody(req, profileSchema);
  if (res) return res;
  return json(await prisma.profile.create({ data }), 201);
});
