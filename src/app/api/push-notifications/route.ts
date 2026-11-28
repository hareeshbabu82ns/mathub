import prisma from "@/server/db";
import { handle, json, requireGrownup } from "@/server/http";

export const dynamic = "force-dynamic";

export const GET = handle("fetch subscriptions", async () => {
  const denied = await requireGrownup();
  if (denied) return denied;
  return json(await prisma.pushSubscription.findMany());
});
