import "server-only";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { isGrownupRequest } from "./auth";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const noContent = () => new NextResponse(null, { status: 204 });
export const error = (message: string, status = 500, extra?: Record<string, unknown>) =>
  NextResponse.json({ error: message, ...extra }, { status });

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

/** Parse a body with zod; returns a 400 response on failure. */
export async function parseBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<{ data: z.infer<T>; res?: undefined } | { data?: undefined; res: NextResponse }> {
  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return { res: error("Invalid request", 400, { issues: z.flattenError(parsed.error) }) };
  return { data: parsed.data };
}

/** Wraps a route handler with consistent logging + not-found mapping. */
export function handle<A extends unknown[]>(label: string, fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025") {
        return error("Not found", 404);
      }
      console.error(`❌ ${label}:`, e);
      return error(`Failed to ${label}`);
    }
  };
}

/** 401 unless the request carries an unlocked grown-ups session (or no PIN is set). */
export async function requireGrownup(): Promise<NextResponse | null> {
  return (await isGrownupRequest()) ? null : error("Grown-ups PIN required", 401);
}

export type RouteCtx<P extends string = "id"> = { params: Promise<Record<P, string>> };
