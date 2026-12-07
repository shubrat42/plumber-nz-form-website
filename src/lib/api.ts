type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

const globalForLimiter = globalThis as typeof globalThis & {
  __enquiryRateLimits?: Map<string, number[]>;
};

const buckets =
  globalForLimiter.__enquiryRateLimits ??
  (globalForLimiter.__enquiryRateLimits = new Map<string, number[]>());

/**
 * Lightweight in-memory limiter. It is per serverless instance, so it is a
 * useful first line of defence rather than a hard quota. Vercel platform
 * protections (WAF/Firewall) should complement it in production.
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    buckets.set(key, recent);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > 5_000) {
    for (const [bucketKey, times] of buckets) {
      if (times.every((time) => now - time >= windowMs)) buckets.delete(bucketKey);
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Browsers send Origin on JSON POSTs. Allow same-host requests and requests
 * without an Origin (e.g. server-side health checks); reject cross-site calls.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originUrl = new URL(origin);
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!host) return false;
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: HeadersInit,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}
