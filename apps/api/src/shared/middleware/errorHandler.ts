import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';

/**
 * Global error handler for the Fastify application.
 * 
 * - Catches all unhandled errors
 * - Logs full stack traces internally (never to client)
 * - Returns generic error messages to prevent information leakage
 * - Handles specific error types: Zod validation, Prisma, JWT
 */
export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  // Log full error internally
  logger.error(
    {
      err: error,
      url: request.url,
      method: request.method,
      ip: request.ip,
    },
    'Unhandled error'
  );

  // Zod validation errors
  if (error instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const field = issue.path.join('.');
      if (!fieldErrors[field]) {
        fieldErrors[field] = [];
      }
      fieldErrors[field].push(issue.message);
    }

    void reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
        details: fieldErrors,
      },
    });
    return;
  }

  // Fastify validation errors (schema-based)
  if (error.validation) {
    void reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input data',
      },
    });
    return;
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    void reply.status(401).send({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired token',
      },
    });
    return;
  }

  // Rate limit errors
  if (error.statusCode === 429) {
    void reply.status(429).send({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please try again later.',
      },
    });
    return;
  }

  // Default: internal server error (never expose details)
  const statusCode = error.statusCode ?? 500;
  void reply.status(statusCode >= 400 ? statusCode : 500).send({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message:
        statusCode >= 400 && statusCode < 500
          ? error.message
          : 'An unexpected error occurred. Please try again later.',
    },
  });
}
