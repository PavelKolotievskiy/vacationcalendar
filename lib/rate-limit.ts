export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

type Bucket = { count: number; resetAt: number };

/**
 * Счётчики попыток живут в памяти процесса: этого достаточно одному инстансу.
 * Несколько экземпляров приложения потребуют общего хранилища (Postgres или Redis).
 */
const buckets = new Map<string, Bucket>();
const CLEANUP_THRESHOLD = 1000;

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  if (buckets.size > CLEANUP_THRESHOLD) {
    for (const [candidate, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(candidate);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  return { ok: true };
}

/** Проверяет несколько лимитов сразу и возвращает самый долгий запрет. */
export function rateLimitAll(
  checks: Array<{ key: string; limit: number; windowMs: number }>,
  now = Date.now(),
): RateLimitResult {
  let retryAfterSeconds = 0;
  for (const check of checks) {
    const result = rateLimit(check.key, check.limit, check.windowMs, now);
    if (!result.ok) retryAfterSeconds = Math.max(retryAfterSeconds, result.retryAfterSeconds);
  }
  return retryAfterSeconds > 0 ? { ok: false, retryAfterSeconds } : { ok: true };
}

/** Только для тестов: очищает счётчики. */
export function resetRateLimits() {
  buckets.clear();
}

/** Адрес клиента по заголовкам прокси; локально — заглушка. */
export function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const address = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim();
  return address || "local";
}
