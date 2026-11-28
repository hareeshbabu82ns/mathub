import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import prisma from "./db";

export const PIN_KEY = "grownupPin";
export const COOKIE = "mathub-grownup";
const SESSION_HOURS = 12;

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) {
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set (16+ chars)");
    return "dev-only-insecure-secret-change-me";
  }
  return s;
}

export async function getPinHash(): Promise<string | null> {
  const row = await prisma.appSetting.findUnique({ where: { key: PIN_KEY } });
  return row?.value ?? null;
}

export async function setPin(pin: string) {
  const value = await bcrypt.hash(pin, 10);
  await prisma.appSetting.upsert({
    where: { key: PIN_KEY },
    update: { value },
    create: { key: PIN_KEY, value },
  });
  return value;
}

export const checkPin = (pin: string, hash: string) => bcrypt.compare(pin, hash);

// The token is bound to the current PIN hash, so changing the PIN logs out every device.
const sign = (exp: number, pinHash: string) =>
  createHmac("sha256", secret()).update(`${exp}.${pinHash}`).digest("base64url");

export function makeToken(pinHash: string) {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  return { token: `${exp}.${sign(exp, pinHash)}`, maxAge: SESSION_HOURS * 3600 };
}

function verifyToken(token: string | undefined, pinHash: string) {
  if (!token) return false;
  const [expStr, sig] = token.split(".");
  const exp = Number(expStr);
  if (!exp || exp < Date.now() || !sig) return false;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(exp, pinHash));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** True when the grown-ups area is unlocked for this request (always true until a PIN is set). */
export async function isGrownupRequest() {
  const hash = await getPinHash();
  if (!hash) return true;
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE)?.value, hash);
}

// ---- naive in-memory throttle for PIN guesses (per client IP) ----
const attempts = new Map<string, { n: number; until: number }>();
const MAX_TRIES = 5;
const LOCK_MS = 60_000;

export async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}

export function throttled(key: string) {
  const a = attempts.get(key);
  if (a && a.until > Date.now()) return Math.ceil((a.until - Date.now()) / 1000);
  return 0;
}

export function recordFailure(key: string) {
  const a = attempts.get(key) ?? { n: 0, until: 0 };
  a.n += 1;
  if (a.n >= MAX_TRIES) {
    a.n = 0;
    a.until = Date.now() + LOCK_MS;
  }
  attempts.set(key, a);
}

export const clearFailures = (key: string) => attempts.delete(key);
