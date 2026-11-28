import { z } from "zod";
import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";

const schema = z.object({
  endpoint: z.string().url(),
  keys: z.record(z.string(), z.string()).optional(),
  topic: z.string().max(50).optional(),
});

export const POST = handle("subscribe to push notifications", async (req: Request) => {
  const { data, res } = await parseBody(req, schema);
  if (res) return res;
  const payload = { endpoint: data.endpoint, keys: data.keys ?? {} };
  const row = await prisma.pushSubscription.upsert({
    where: { endpoint: data.endpoint },
    update: { data: payload, topic: data.topic || "default" },
    create: { endpoint: data.endpoint, data: payload, topic: data.topic || "default" },
  });
  return json({ success: true, id: row.id });
});
