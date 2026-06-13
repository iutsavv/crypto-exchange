import { PrismaClient } from '@prisma/client';

/**
 * Singleton Prisma client instance.
 * Uses lazy instantiation and connection pooling.
 * In development, attaches to globalThis to prevent hot-reload connection leaks.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env['NODE_ENV'] === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  });

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
