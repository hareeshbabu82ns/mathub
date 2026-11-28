import { cookies } from "next/headers";
import { z } from "zod";
import { checkPin, clearFailures, clientKey, COOKIE, getPinHash, makeToken, recordFailure, throttled } from "@/server/auth";
import { error, json, parseBody } from "@/server/http";

export async function POST(req: Request) {
  const { data, res } = await parseBody(req, z.object({ pin: z.string().max(12) }));
  if (res) return res;
  const key = await clientKey();
  const wait = throttled(key);
  if (wait) return error(`Too many tries. Wait ${wait}s.`, 429, { retryAfter: wait });
  const hash = await getPinHash();
  if (!hash) return error("No PIN set yet", 409);
  if (!(await checkPin(data.pin, hash))) {
    recordFailure(key);
    return error("Wrong PIN", 401);
  }
  clearFailures(key);
  const { token, maxAge } = makeToken(hash);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1",
    path: "/",
    maxAge,
  });
  return json({ unlocked: true });
}
