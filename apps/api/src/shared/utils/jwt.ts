import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
/** JWT access token payload */
export interface TokenPayload {
  sub: string;
  role: string;
  iat: number;
  exp: number;
}

/**
 * Generate a short-lived JWT access token using RS256.
 *
 * @param payload - Token payload containing userId and role
 * @returns Signed JWT access token
 */
export function generateAccessToken(payload: {
  sub: string;
  role: string;
}): string {
  return jwt.sign(payload, env.JWT_PRIVATE_KEY, {
    algorithm: 'RS256',
    expiresIn: env.JWT_ACCESS_EXPIRY,
    issuer: 'crypto-exchange',
  });
}

/**
 * Verify and decode a JWT access token.
 *
 * @param token - The JWT token to verify
 * @returns Decoded token payload
 * @throws If the token is invalid or expired
 */
export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, env.JWT_PUBLIC_KEY, {
    algorithms: ['RS256'],
    issuer: 'crypto-exchange',
  }) as TokenPayload;
}

/**
 * Generate a cryptographically secure opaque refresh token.
 * This token is NOT a JWT — it's a random string stored hashed in the DB.
 *
 * @returns A 64-character hex string
 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Calculate the refresh token expiry date.
 *
 * @returns Date object set to JWT_REFRESH_EXPIRY_DAYS from now
 */
export function getRefreshTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + env.JWT_REFRESH_EXPIRY_DAYS);
  return expiry;
}
