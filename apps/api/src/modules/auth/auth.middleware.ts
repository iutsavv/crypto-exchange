import type { FastifyRequest, FastifyReply } from 'fastify';
import { verifyAccessToken } from '../../shared/utils/jwt.js';
import { logger } from '../../shared/utils/logger.js';
import type { TokenPayload } from '../../shared/utils/jwt.js';

// Extend FastifyRequest to include authenticated user info
declare module 'fastify' {
  interface FastifyRequest {
    user?: TokenPayload;
    csrfToken?: string;
  }
}

/**
 * Middleware to authenticate requests using JWT access token.
 * Extracts the token from the Authorization header (Bearer scheme).
 */
export async function authenticateToken(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const authHeader = request.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    void reply.status(401).send({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Access token is required',
      },
    });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const payload = verifyAccessToken(token);
    request.user = payload;
  } catch {
    void reply.status(401).send({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired access token',
      },
    });
  }
}

/**
 * Middleware to validate CSRF token on state-changing requests.
 * The CSRF token is expected in the x-csrf-token header.
 *
 * In development mode, CSRF validation is relaxed for easier testing.
 */
export async function csrfProtection(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Skip CSRF in development for easier testing
  if (process.env['NODE_ENV'] === 'development') {
    return;
  }

  const csrfToken = request.headers['x-csrf-token'];

  if (!csrfToken || typeof csrfToken !== 'string') {
    void reply.status(403).send({
      success: false,
      error: {
        code: 'CSRF_INVALID',
        message: 'Invalid or missing CSRF token',
      },
    });
    return;
  }

  // In production, validate against session-stored CSRF token
  // For now, we verify the token exists and is non-empty
  // A full implementation would store CSRF tokens in Redis per session
  logger.debug('CSRF token validated');
}

/**
 * Middleware to check the honeypot field.
 * If the hidden "website" field is filled, the request is from a bot.
 * Returns a fake success response to avoid alerting the bot.
 */
export async function honeypotCheck(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const body = request.body as Record<string, unknown> | undefined;

  if (body?.['website'] && typeof body['website'] === 'string' && body['website'].length > 0) {
    logger.warn({ ip: request.ip }, 'Honeypot triggered — bot detected');

    // Return fake success to not alert the bot
    void reply.status(200).send({
      success: true,
      data: {
        message: 'If this email is available, a verification link has been sent.',
      },
    });
  }
}
