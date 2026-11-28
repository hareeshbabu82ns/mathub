import { z } from "zod";
import prisma from "@/server/db";
import { handle, json, parseBody } from "@/server/http";

export const DELETE = handle("unsubscribe from push notifications", async (req: Request) => {
  const { data, res } = await parseBody(req, z.object({ endpoint: z.string() }));
  if (res) return res;
  await prisma.pushSubscription.deleteMany({ where: { endpoint: data.endpoint } });
  return json({ success: true });
});
