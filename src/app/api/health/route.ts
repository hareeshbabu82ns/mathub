import prisma from "@/server/db";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
    return json({ status: "ok", db: "up", timestamp: new Date().toISOString() });
  } catch {
    return json({ status: "degraded", db: "down", timestamp: new Date().toISOString() }, 503);
  }
}
