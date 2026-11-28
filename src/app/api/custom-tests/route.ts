import prisma from "@/server/db";
import { handle, json, parseBody, requireGrownup } from "@/server/http";
import { customTestSchema } from "@/server/schemas";

export const dynamic = "force-dynamic";

export const GET = handle("fetch custom tests", async () =>
  json(await prisma.customTest.findMany({ orderBy: { createdAt: "desc" } }))
);

export const POST = handle("create custom test", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { data, res } = await parseBody(req, customTestSchema);
  if (res) return res;
  return json(await prisma.customTest.create({ data }), 201);
});
