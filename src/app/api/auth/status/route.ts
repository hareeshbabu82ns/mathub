import { getPinHash, isGrownupRequest } from "@/server/auth";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const pinSet = !!(await getPinHash());
  return json({ pinSet, unlocked: await isGrownupRequest() });
}
