import { prisma } from "@/lib/prisma";

export type RateLimitResult = {
  allowed: boolean;
  retryAfterMs: number;
};

/**
 * Persistent fixed-window rate limiter backed by PostgreSQL (AuthThrottle),
 * so limits work across serverless instances. Uses a single atomic upsert.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const [row] = await prisma.$queryRaw<Array<{ attempts: number; resetAt: Date }>>`
    INSERT INTO "AuthThrottle" ("key", "attempts", "resetAt")
    VALUES (${key}, 1, NOW() + (${windowMs}::double precision * INTERVAL '1 millisecond'))
    ON CONFLICT ("key") DO UPDATE SET
      "attempts" = CASE WHEN "AuthThrottle"."resetAt" <= NOW() THEN 1 ELSE LEAST("AuthThrottle"."attempts" + 1, 1000000) END,
      "resetAt" = CASE WHEN "AuthThrottle"."resetAt" <= NOW() THEN NOW() + (${windowMs}::double precision * INTERVAL '1 millisecond') ELSE "AuthThrottle"."resetAt" END
    RETURNING "attempts", "resetAt"
  `;
  if (!row) return { allowed: false, retryAfterMs: windowMs };
  if (row.attempts > limit) {
    const resetAt = row.resetAt instanceof Date ? row.resetAt.getTime() : Number(row.resetAt);
    return {
      allowed: false,
      retryAfterMs: Math.max(0, resetAt - Date.now()),
    };
  }
  return { allowed: true, retryAfterMs: 0 };
}

export function getClientIpFromHeaders(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  // The right-most entry is appended by the nearest trusted proxy; the
  // left-most entries can be client-supplied and must not be trusted.
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    const last = parts.at(-1);
    if (last) return last;
  }
  return "unknown";
}

export function getClientIp(request: Request): string {
  return getClientIpFromHeaders(request.headers);
}

function parseHost(value: string): string | null {
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * CSRF: validasi Origin/Referer untuk API route non-server-action.
 * Fail closed: request harus menyertakan Origin atau Referer yang cocok dengan
 * host request (atau NEXT_PUBLIC_APP_URL bila request melewati proxy internal).
 */
export function isSameOrigin(request: Request): boolean {
  const allowedHosts = new Set<string>();
  const requestHost = parseHost(request.url);
  if (requestHost) allowedHosts.add(requestHost);
  const envHost = process.env.NEXT_PUBLIC_APP_URL
    ? parseHost(process.env.NEXT_PUBLIC_APP_URL)
    : null;
  if (envHost) allowedHosts.add(envHost);
  if (allowedHosts.size === 0) return false;

  let sawSource = false;
  for (const headerName of ["origin", "referer"]) {
    const value = request.headers.get(headerName);
    if (!value) continue;
    sawSource = true;
    const host = parseHost(value);
    if (!host || !allowedHosts.has(host)) return false;
  }
  return sawSource;
}
