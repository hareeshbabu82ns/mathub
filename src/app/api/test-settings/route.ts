import { z } from "zod";
import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = handle("fetch test settings", async () => json(await prisma.testSetting.findMany()));

const upsertSchema = z.object({
  type: z.enum(["ARITHMETIC", "ABACUS", "SUDOKU", "CUSTOM"]),
  settings: z.record(z.string(), z.any()),
});

export const POST = handle("save test setting", async (req: Request) => {
  const { data, res } = await parseBody(req, upsertSchema);
  if (res) return res;
  const row = await prisma.testSetting.upsert({
    where: { type: data.type },
    update: { settings: data.settings },
    create: { type: data.type, settings: data.settings },
  });
  return json(row);
});
