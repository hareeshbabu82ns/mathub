import prisma from "@/server/db";
import { handle, json, parseBody, requireGrownup } from "@/server/http";
import { writingPageSchema } from "@/server/schemas";
import { serializePage } from "@/server/writing";

export const dynamic = "force-dynamic";

/** GET ?from=YYYY-MM-DD&to=YYYY-MM-DD — parent-made pages. */
export const GET = handle("fetch writing pages", async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const from = sp.get("from") || undefined;
  const to = sp.get("to") || undefined;
  const rows = await prisma.writingPage.findMany({
    where: { date: { ...(from && { gte: from }), ...(to && { lte: to }) } },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: 200,
  });
  return json(rows.map(serializePage));
});

export const POST = handle("create writing page", async (req: Request) => {
  const denied = await requireGrownup();
  if (denied) return denied;
  const { data, res } = await parseBody(req, writingPageSchema);
  if (res) return res;
  const row = await prisma.writingPage.create({ data: { ...data, profileId: data.profileId || null } });
  return json(serializePage(row), 201);
});
