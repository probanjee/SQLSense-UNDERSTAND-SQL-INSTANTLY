import { NextRequest, NextResponse } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_BUCKETS = 2000;
const store = new Map<string, Bucket>();

function pruneExpired(now: number) {
  if (store.size < MAX_BUCKETS) return;
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  // If still oversized after pruning expired entries, clear oldest slots.
  if (store.size >= MAX_BUCKETS) {
    const excess = store.size - Math.floor(MAX_BUCKETS / 2);
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed++;
      if (removed >= excess) break;
    }
  }
}

/** Extracts a normalized client identifier from reverse-proxy headers. */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();
  if (forwarded) return forwarded;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Fixed-window in-memory rate limit check per runtime instance.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    pruneExpired(now);
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

/** Clears internal rate limit buckets (intended for unit tests). */
export function resetRateLimitsForTest(): void {
  store.clear();
}

/** Returns a standardized HTTP 429 JSON response with Retry-After header. */
export function rateLimitResponse(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: "Too many attempts. Please wait and try again." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
      },
    },
  );
}
