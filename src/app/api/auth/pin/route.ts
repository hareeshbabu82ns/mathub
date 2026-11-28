import { cookies } from "next/headers";
import { z } from "zod";
import { COOKIE, getPinHash, isGrownupRequest, makeToken, setPin } from "@/server/auth";
import { error, json, parseBody } from "@/server/http";
import { pinSchema } from "@/server/schemas";

/**
 * Create the grown-ups PIN (first run) or change it (requires an unlocked
 * session). Setting a PIN also unlocks this device.
 */
export async function POST(req: Request) {
  const { data, res } = await parseBody(req, z.object({ pin: pinSchema }));
  if (res) return res;
  const existing = await getPinHash();
  if (existing && !(await isGrownupRequest())) return error("Unlock with the current PIN first", 401);
  const hash = await setPin(data.pin);
  const { token, maxAge } = makeToken(hash);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge,
  });
  return json({ pinSet: true, unlocked: true });
}
