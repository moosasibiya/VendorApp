import { Injectable, Logger } from '@nestjs/common';
import { Redis } from '@upstash/redis';

export type RateLimitDecision = {
  allowed: boolean;
  currentCount: number;
  resetAtMs: number;
};

@Injectable()
export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);
  private readonly redis: Redis | null;
  private readonly redisKeyPrefix =
    process.env.RATE_LIMIT_KEY_PREFIX?.trim() || 'vendorapp';
  private readonly memoryWindow = new Map<
    string,
    { count: number; resetAtMs: number }
  >();

  constructor() {
    const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
    const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

    if ((redisUrl && !redisToken) || (!redisUrl && redisToken)) {
      this.logger.warn(
        'Incomplete Upstash Redis configuration. Falling back to in-memory rate limiting.',
      );
    }

    if (redisUrl && redisToken) {
      this.redis = new Redis({
        url: redisUrl,
        token: redisToken,
      });
    } else {
      this.redis = null;
      if (process.env.NODE_ENV === 'production') {
        this.logger.warn(
          'UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not configured. In-memory rate limiting is process-local.',
        );
      }
    }
  }

  async consume(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<RateLimitDecision> {
    if (this.redis) {
      try {
        return await this.consumeRedis(key, limit, windowSeconds);
      } catch (error) {
        this.logger.warn(
          `Redis rate-limit fallback to memory for key=${key}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    return this.consumeMemory(key, limit, windowSeconds);
  }

  // INCR, the conditional first-hit EXPIRE, and the TTL read all happen inside one
  // Lua script instead of three separate REST round trips. Redis runs the whole
  // script as a single atomic operation, so a network failure or crash between
  // steps can no longer leave a key incremented with no TTL — previously that left
  // the bucket rate-limited forever, since nothing would ever expire it again.
  private static readonly INCR_WITH_EXPIRY_SCRIPT = `
    local current = redis.call("INCR", KEYS[1])
    if current == 1 then
      redis.call("EXPIRE", KEYS[1], ARGV[1])
    end
    local ttl = redis.call("TTL", KEYS[1])
    return {current, ttl}
  `;

  private async consumeRedis(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<RateLimitDecision> {
    const redisKey = `${this.redisKeyPrefix}:ratelimit:${key}`;
    const [currentCount, ttlSeconds] = await this.redis!.eval<
      [number],
      [number, number]
    >(RateLimitService.INCR_WITH_EXPIRY_SCRIPT, [redisKey], [windowSeconds]);
    const resetAtMs =
      ttlSeconds > 0
        ? Date.now() + ttlSeconds * 1000
        : Date.now() + windowSeconds * 1000;
    return {
      allowed: currentCount <= limit,
      currentCount,
      resetAtMs,
    };
  }

  private consumeMemory(
    key: string,
    limit: number,
    windowSeconds: number,
  ): RateLimitDecision {
    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const existing = this.memoryWindow.get(key);

    if (!existing || existing.resetAtMs <= now) {
      const next = { count: 1, resetAtMs: now + windowMs };
      this.memoryWindow.set(key, next);
      this.cleanupMemory(now);
      return { allowed: true, currentCount: 1, resetAtMs: next.resetAtMs };
    }

    existing.count += 1;
    this.memoryWindow.set(key, existing);
    return {
      allowed: existing.count <= limit,
      currentCount: existing.count,
      resetAtMs: existing.resetAtMs,
    };
  }

  private cleanupMemory(now: number): void {
    if (this.memoryWindow.size < 2000) return;
    for (const [key, value] of this.memoryWindow.entries()) {
      if (value.resetAtMs <= now) {
        this.memoryWindow.delete(key);
      }
    }
  }
}
