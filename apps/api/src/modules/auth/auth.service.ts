import { prisma } from '../../shared/db/prisma.js';
import {
  hashPassword,
  verifyPassword,
  encryptAES256,
  hashSHA256,
} from '../../shared/utils/crypto.js';
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiry,
} from '../../shared/utils/jwt.js';
import { logger } from '../../shared/utils/logger.js';
import type { RegisterInput, LoginInput, RequestMeta } from './auth.types.js';

/**
 * Custom error class for auth-specific errors with HTTP status codes.
 */
export class AuthError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

/**
 * Normalize an email address to lowercase + trim.
 */
function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

function fallbackName(email: string): string {
  const localPart = email.split('@')[0] || 'User';
  return localPart
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/**
 * Register a new user.
 *
 * Simple flow:
 * 1. Normalize email
 * 2. Check if email already exists
 * 3. Hash password
 * 4. Encrypt phone number
 * 5. Create user (marked as verified)
 * 6. Return success
 */
export async function registerUser(
  data: RegisterInput,
  meta: RequestMeta
): Promise<{ message: string }> {
  const normalizedEmail = normalizeEmail(data.email);

  // Check if email already registered
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new AuthError('An account with this email already exists', 409);
  }

  // Hash password with argon2id
  const passwordHash = await hashPassword(data.password);

  // Encrypt phone number with AES-256
  const phoneEncrypted = encryptAES256(data.phoneNumber);

  // Create user — immediately verified (no email verification needed)
  await prisma.user.create({
    data: {
      email: normalizedEmail,
      fullName: data.fullName || fallbackName(normalizedEmail),
      avatarSeed: normalizedEmail,
      passwordHash,
      phoneEncrypted,
      isVerified: true,
    },
  });

  logger.info({ email: normalizedEmail }, 'User registered successfully');

  return { message: 'Registration successful' };
}

/**
 * Authenticate a user and issue tokens.
 *
 * Simple flow:
 * 1. Normalize email
 * 2. Find user by email
 * 3. Verify password
 * 4. Issue access + refresh tokens
 * 5. Create session
 */
export async function loginUser(
  data: LoginInput,
  meta: RequestMeta
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarSeed: string;
    role: string;
    isVerified: boolean;
    isTwoFAEnabled: boolean;
  };
}> {
  const normalizedEmail = normalizeEmail(data.email);

  // Find user
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new AuthError('Invalid email or password', 401);
  }

  if (user.isSuspended) {
    throw new AuthError('This account has been suspended. Please contact support.', 403);
  }

  // Verify password
  const isValid = await verifyPassword(user.passwordHash, data.password);
  if (!isValid) {
    throw new AuthError('Invalid email or password', 401);
  }

  // Generate tokens
  const accessToken = generateAccessToken({
    sub: user.id,
    role: user.role,
  });
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashSHA256(refreshToken);
  const expiresAt = getRefreshTokenExpiry();

  // Create session
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: refreshTokenHash,
      ipAddress: meta.ip,
      userAgent: meta.userAgent,
      expiresAt,
    },
  });

  logger.info({ userId: user.id }, 'User logged in');

  return {
    accessToken,
    refreshToken,
    expiresIn: 900, // 15 minutes in seconds
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName || fallbackName(user.email),
      avatarSeed: user.avatarSeed || user.email,
      role: user.role,
      isVerified: user.isVerified,
      isTwoFAEnabled: user.isTwoFAEnabled,
    },
  };
}

export async function getCurrentUser(userId: string): Promise<{
  id: string;
  email: string;
  fullName: string;
  avatarSeed: string;
  role: string;
  isVerified: boolean;
  isTwoFAEnabled: boolean;
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarSeed: true,
      role: true,
      isVerified: true,
      isTwoFAEnabled: true,
    },
  });

  if (!user) {
    throw new AuthError('User not found', 404);
  }

  return {
    ...user,
    fullName: user.fullName || fallbackName(user.email),
    avatarSeed: user.avatarSeed || user.email,
  };
}

export async function updateProfile(params: {
  userId: string;
  fullName: string;
  avatarSeed?: string;
}) {
  const user = await prisma.user.update({
    where: { id: params.userId },
    data: {
      fullName: params.fullName,
      avatarSeed: params.avatarSeed || params.fullName,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      avatarSeed: true,
      role: true,
      isVerified: true,
      isTwoFAEnabled: true,
    },
  });

  return {
    ...user,
    fullName: user.fullName || fallbackName(user.email),
    avatarSeed: user.avatarSeed || user.email,
  };
}

/**
 * Refresh an access token using a valid refresh token.
 * Token rotation — each refresh issues a new refresh token.
 */
export async function refreshTokens(
  oldRefreshToken: string,
  meta: RequestMeta
): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}> {
  const tokenHash = hashSHA256(oldRefreshToken);

  const session = await prisma.session.findUnique({
    where: { refreshToken: tokenHash },
    include: { user: true },
  });

  if (!session) {
    throw new AuthError('Invalid refresh token', 401);
  }

  if (session.expiresAt < new Date()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    throw new AuthError('Refresh token has expired', 401);
  }

  // Token rotation: delete old session, create new one
  const newRefreshToken = generateRefreshToken();
  const newRefreshTokenHash = hashSHA256(newRefreshToken);
  const newExpiresAt = getRefreshTokenExpiry();

  await prisma.$transaction([
    prisma.session.deleteMany({ where: { id: session.id } }),
    prisma.session.create({
      data: {
        userId: session.userId,
        refreshToken: newRefreshTokenHash,
        ipAddress: meta.ip,
        userAgent: meta.userAgent,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  const accessToken = generateAccessToken({
    sub: session.userId,
    role: session.user.role,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
    expiresIn: 900,
  };
}

/**
 * Logout a user by invalidating their session.
 */
export async function logoutUser(
  refreshToken: string,
  _meta: RequestMeta
): Promise<void> {
  const tokenHash = hashSHA256(refreshToken);

  const session = await prisma.session.findUnique({
    where: { refreshToken: tokenHash },
  });

  if (session) {
    await prisma.session.delete({ where: { id: session.id } });
  }
}

/**
 * Verify an email verification token (kept for compatibility but not used in simplified flow).
 */
export async function verifyEmailToken(token: string): Promise<{ message: string }> {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!record) {
    throw new AuthError('Invalid verification token', 400);
  }

  if (record.usedAt) {
    throw new AuthError('This verification link has already been used', 400);
  }

  if (record.expiresAt < new Date()) {
    throw new AuthError('This verification link has expired', 400);
  }

  await prisma.$transaction([
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { isVerified: true },
    }),
  ]);

  return { message: 'Email verified successfully.' };
}
