import type { D1DatabaseLike } from './types';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

export function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get('X-Forwarded-For');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'unknown';
}

export async function checkRateLimit(
  db: D1DatabaseLike,
  bucketKey: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): Promise<RateLimitResult> {
  const row = await db
    .prepare('SELECT count, window_start FROM rate_limits WHERE bucket_key = ?')
    .bind(bucketKey)
    .first<{ count: number; window_start: number }>();

  if (!row || nowMs - row.window_start >= windowMs) {
    return { allowed: true, retryAfterSeconds: 0, remaining: limit };
  }

  if (row.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((row.window_start + windowMs - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  return { allowed: true, retryAfterSeconds: 0, remaining: Math.max(0, limit - row.count) };
}

export async function consumeRateLimit(
  db: D1DatabaseLike,
  bucketKey: string,
  limit: number,
  windowMs: number,
  nowMs = Date.now()
): Promise<RateLimitResult> {
  const row = await db
    .prepare('SELECT count, window_start FROM rate_limits WHERE bucket_key = ?')
    .bind(bucketKey)
    .first<{ count: number; window_start: number }>();

  if (!row || nowMs - row.window_start >= windowMs) {
    await db
      .prepare(
        `INSERT INTO rate_limits (bucket_key, count, window_start)
         VALUES (?, 1, ?)
         ON CONFLICT(bucket_key) DO UPDATE SET count = 1, window_start = excluded.window_start`
      )
      .bind(bucketKey, nowMs)
      .run();
    return { allowed: true, retryAfterSeconds: 0, remaining: Math.max(0, limit - 1) };
  }

  if (row.count >= limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((row.window_start + windowMs - nowMs) / 1000));
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  const nextCount = row.count + 1;
  await db
    .prepare('UPDATE rate_limits SET count = ? WHERE bucket_key = ?')
    .bind(nextCount, bucketKey)
    .run();

  return { allowed: true, retryAfterSeconds: 0, remaining: Math.max(0, limit - nextCount) };
}

export async function clearRateLimit(db: D1DatabaseLike, bucketKey: string): Promise<void> {
  await db.prepare('DELETE FROM rate_limits WHERE bucket_key = ?').bind(bucketKey).run();
}
