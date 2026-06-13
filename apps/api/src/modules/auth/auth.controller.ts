import type { FastifyRequest, FastifyReply } from 'fastify';
import { registerSchema, loginSchema, updateProfileSchema } from './auth.types.js';
import {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile,
  refreshTokens,
  logoutUser,
  verifyEmailToken,
  AuthError,
} from './auth.service.js';
import { generateCSRFToken } from '../../shared/utils/crypto.js';
import { logger } from '../../shared/utils/logger.js';
import { env } from '../../shared/config/env.js';

/**
 * Extract request metadata (IP + user agent) for audit logging.
 */
function getRequestMeta(request: FastifyRequest) {
  return {
    ip: request.ip || request.headers['x-forwarded-for']?.toString() || 'unknown',
    userAgent: request.headers['user-agent'] || 'unknown',
  };
}

/**
 * Handle user registration.
 * Validates input, delegates to service, returns generic message.
 */
export async function registerController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const parsed = registerSchema.parse(request.body);
    const meta = getRequestMeta(request);
    const result = await registerUser(parsed, meta);

    void reply.status(201).send({
      success: true,
      data: result,
    });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Handle user login.
 * Validates input, issues tokens, sets httpOnly cookie for refresh token.
 */
export async function loginController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const parsed = loginSchema.parse(request.body);
    const meta = getRequestMeta(request);
    const result = await loginUser(parsed, meta);

    // Set refresh token as httpOnly, Secure, SameSite=Strict cookie
    void reply
      .setCookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: env.isProd,
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: env.JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60, // days → seconds
      })
      .status(200)
      .send({
        success: true,
        data: {
          accessToken: result.accessToken,
          expiresIn: result.expiresIn,
          user: result.user,
        },
      });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Handle token refresh.
 * Reads refresh token from httpOnly cookie, rotates tokens.
 */
export async function refreshController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const refreshToken = (request.cookies as Record<string, string | undefined>)['refreshToken'];

    if (!refreshToken) {
      void reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Refresh token is required',
        },
      });
      return;
    }

    const meta = getRequestMeta(request);
    const result = await refreshTokens(refreshToken, meta);

    // Set new refresh token cookie (token rotation)
    void reply
      .setCookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: env.isProd,
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: env.JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60,
      })
      .status(200)
      .send({
        success: true,
        data: {
          accessToken: result.accessToken,
          expiresIn: result.expiresIn,
        },
      });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Handle user logout.
 * Invalidates session and clears the refresh token cookie.
 */
export async function logoutController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const refreshToken = (request.cookies as Record<string, string | undefined>)['refreshToken'];

    if (refreshToken) {
      const meta = getRequestMeta(request);
      await logoutUser(refreshToken, meta);
    }

    void reply
      .clearCookie('refreshToken', {
        httpOnly: true,
        secure: env.isProd,
        sameSite: 'strict',
        path: '/api/auth',
      })
      .status(200)
      .send({
        success: true,
        data: { message: 'Logged out successfully' },
      });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Handle email verification.
 * Validates token from query parameter, marks user as verified.
 */
export async function verifyEmailController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const { token } = request.query as { token?: string };

    if (!token) {
      void reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Verification token is required',
        },
      });
      return;
    }

    const result = await verifyEmailToken(token);

    void reply.status(200).send({
      success: true,
      data: result,
    });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Issue a CSRF token for use in subsequent POST requests.
 */
export async function csrfTokenController(
  _request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const token = generateCSRFToken();

  void reply.status(200).send({
    success: true,
    data: { csrfToken: token },
  });
}

export async function meController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    if (!request.user?.sub) {
      void reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Access token is required',
        },
      });
      return;
    }

    const user = await getCurrentUser(request.user.sub);
    void reply.status(200).send({
      success: true,
      data: user,
    });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

export async function updateProfileController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    if (!request.user?.sub) {
      void reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Access token is required',
        },
      });
      return;
    }

    const parsed = updateProfileSchema.parse(request.body);
    const user = await updateProfile({
      userId: request.user.sub,
      fullName: parsed.fullName,
      avatarSeed: parsed.avatarSeed,
    });

    void reply.status(200).send({
      success: true,
      data: user,
    });
  } catch (error) {
    handleAuthError(error, reply);
  }
}

/**
 * Centralized error handler for auth controllers.
 * Maps AuthError to appropriate HTTP status codes.
 */
function handleAuthError(error: unknown, reply: FastifyReply): void {
  if (error instanceof AuthError) {
    void reply.status(error.statusCode).send({
      success: false,
      error: {
        code: 'AUTH_ERROR',
        message: error.message,
      },
    });
    return;
  }

  // Re-throw for the global error handler
  throw error;
}
