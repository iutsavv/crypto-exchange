import type { FastifyInstance } from 'fastify';
import {
  registerController,
  loginController,
  refreshController,
  logoutController,
  verifyEmailController,
  csrfTokenController,
  meController,
  updateProfileController,
} from './auth.controller.js';
import { authenticateToken } from './auth.middleware.js';

/**
 * Register all authentication routes.
 *
 * Routes:
 * - POST /api/auth/register  — User registration
 * - POST /api/auth/login     — User login
 * - POST /api/auth/refresh   — Token refresh via httpOnly cookie
 * - POST /api/auth/logout    — Logout and invalidate session
 * - GET  /api/auth/verify-email — Email verification via token
 * - GET  /api/auth/csrf-token   — Issue CSRF token
 */
export async function authRoutes(app: FastifyInstance): Promise<void> {
  // CSRF token endpoint
  app.get('/csrf-token', csrfTokenController);

  // Email verification
  app.get('/verify-email', verifyEmailController);

  // Registration — simple, no rate limit / honeypot / csrf
  app.post('/register', registerController);

  // Login — simple, no rate limit / honeypot / csrf
  app.post('/login', loginController);

  // Token refresh
  app.post('/refresh', refreshController);

  // Logout
  app.post('/logout', logoutController);

  // Current authenticated user
  app.get('/me', { preHandler: [authenticateToken] }, meController);
  app.patch('/me', { preHandler: [authenticateToken] }, updateProfileController);
}
