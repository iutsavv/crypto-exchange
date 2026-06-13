import type { FastifyInstance } from 'fastify';
import rateLimit from '@fastify/rate-limit';
import { env } from '../config/env.js';

/**
 * Register global rate limiter on the Fastify instance.
 * Uses Redis as the backing store if configured, otherwise
 * falls back to the built-in in-memory store.
 *
 * Auth-specific rate limits are applied per-route in auth.routes.ts.
 */
export async function registerRateLimiter(
  app: FastifyInstance
): Promise<void> {
  const config: Parameters<typeof rateLimit>[1] = {
    max: 100,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
      },
    }),
  };

  // Use Redis store if configured
  if (env.REDIS_URL) {
    const { default: Redis } = await import('ioredis');
    const redis = new Redis(env.REDIS_URL);
    // @ts-expect-error -- ioredis is compatible with rate-limit's Redis interface
    config.redis = redis;
  }

  await app.register(rateLimit, config);
}
