import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { registerHelmet } from './shared/middleware/helmet.js';
import { registerRateLimiter } from './shared/middleware/rateLimiter.js';
import { errorHandler } from './shared/middleware/errorHandler.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { depositRoutes } from './modules/deposits/deposit.routes.js';
import { withdrawalRoutes } from './modules/withdrawals/withdrawal.routes.js';
import { logger } from './shared/utils/logger.js';
import { env } from './shared/config/env.js';

/**
 * Create and configure the Fastify application instance.
 * Registers all plugins, middleware, and routes.
 *
 * @returns Configured Fastify instance ready to listen
 */
export async function buildApp() {
  const app = Fastify({
    logger: false, // We use our own Pino instance
    trustProxy: true, // Required for IP detection behind proxies
    bodyLimit: 6 * 1024 * 1024,
  });

  // ── Security Headers ──
  await registerHelmet(app);

  // ── CORS ──
  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-csrf-token'],
  });

  // ── Cookies ──
  await app.register(cookie, {
    secret: env.HMAC_SECRET,
  });

  // ── Rate Limiting ──
  await registerRateLimiter(app);

  // ── Global Error Handler ──
  app.setErrorHandler(errorHandler);

  // ── Health Check ──
  app.get('/api/health', async () => ({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    },
  }));

  // ── Auth Routes ──
  await app.register(authRoutes, { prefix: '/api/auth' });

  // ── Wallet & Deposit Routes ──
  await app.register(depositRoutes, { prefix: '/api' });
  await app.register(withdrawalRoutes, { prefix: '/api' });
  await app.register(adminRoutes, { prefix: '/api/admin' });

  // ── Request Logging ──
  app.addHook('onRequest', async (request) => {
    logger.debug(
      {
        method: request.method,
        url: request.url,
        ip: request.ip,
      },
      'Incoming request'
    );
  });

  app.addHook('onResponse', async (request, reply) => {
    logger.info(
      {
        method: request.method,
        url: request.url,
        statusCode: reply.statusCode,
        responseTime: reply.elapsedTime,
      },
      'Request completed'
    );
  });

  return app;
}
