import crypto from 'node:crypto';
import argon2 from 'argon2';
import { env } from '../config/env.js';

/**
 * Hash a password using argon2id with secure parameters.
 * argon2id is the recommended variant — resistant to both side-channel
 * and GPU-based attacks.
 *
 * @param password - The plaintext password to hash
 * @returns The argon2id hash string
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536, // 64 MB
    timeCost: 3,
    parallelism: 4,
    hashLength: 32,
  });
}

/**
 * Verify a password against an argon2id hash.
 * Uses constant-time comparison internally.
 *
 * @param hash - The stored argon2id hash
 * @param password - The plaintext password to verify
 * @returns True if the password matches the hash
 */
export async function verifyPassword(
  hash: string,
  password: string
): Promise<boolean> {
  try {
    return await argon2.verify(hash, password);
  } catch {
    return false;
  }
}

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Returns a string in the format: iv:authTag:ciphertext (all hex-encoded).
 *
 * @param plaintext - The string to encrypt
 * @returns Encrypted string in iv:authTag:ciphertext format
 */
export function encryptAES256(plaintext: string): string {
  const key = Buffer.from(env.AES_ENCRYPTION_KEY, 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypt an AES-256-GCM encrypted string.
 *
 * @param ciphertext - The encrypted string in iv:authTag:ciphertext format
 * @returns The decrypted plaintext string
 */
export function decryptAES256(ciphertext: string): string {
  const key = Buffer.from(env.AES_ENCRYPTION_KEY, 'hex');
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid ciphertext format');
  }
  const [ivHex, authTagHex, encryptedHex] = parts as [string, string, string];

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Hash a value with SHA-256.
 * Used for hashing refresh tokens before storing in DB.
 *
 * @param value - The value to hash
 * @returns The hex-encoded SHA-256 hash
 */
export function hashSHA256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Generate an HMAC-SHA256 token for email verification.
 *
 * @param data - The data to sign (e.g., userId + timestamp)
 * @returns The hex-encoded HMAC token
 */
export function generateHMACToken(data: string): string {
  return crypto
    .createHmac('sha256', env.HMAC_SECRET)
    .update(data)
    .digest('hex');
}

/**
 * Verify an HMAC-SHA256 token using constant-time comparison.
 *
 * @param token - The token to verify
 * @param data - The original data that was signed
 * @returns True if the token is valid
 */
export function verifyHMACToken(token: string, data: string): boolean {
  const expected = generateHMACToken(data);
  return crypto.timingSafeEqual(
    Buffer.from(token, 'hex'),
    Buffer.from(expected, 'hex')
  );
}

/**
 * Generate a cryptographically secure random token.
 *
 * @param bytes - Number of random bytes (default 32)
 * @returns Hex-encoded random string
 */
export function generateSecureToken(bytes: number = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Generate a CSRF token.
 * @returns A random CSRF token string
 */
export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('hex');
}
