import { buildApp } from './app.js';
import { env } from './shared/config/env.js';
import { logger } from './shared/utils/logger.js';

/**
 * Server entry point.
 * Creates the Fastify app, listens on the configured port,
 * and handles graceful shutdown signals.
 */
async function start(): Promise<void> {
  const app = await buildApp();

  try {
    const address = await app.listen({
      port: env.PORT,
      host: '0.0.0.0',
    });

    logger.info(`🚀 Crypto Exchange API running at ${address}`);
    logger.info(`📋 Environment: ${env.NODE_ENV}`);
    logger.info(`🔒 CORS origin: ${env.CORS_ORIGIN}`);

    if (env.isDev) {
      logger.info(`📡 Health check: http://localhost:${env.PORT}/api/health`);
      logger.info(`🔑 Auth routes:  http://localhost:${env.PORT}/api/auth`);
    }
  } catch (err) {
    logger.fatal({ err }, 'Failed to start server');
    process.exit(1);
  }

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received — shutting down gracefully`);
    await app.close();
    process.exit(0);
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

void start();
