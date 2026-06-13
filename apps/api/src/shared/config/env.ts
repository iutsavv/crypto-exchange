import { z } from 'zod';
import dotenv from 'dotenv';
import crypto from 'node:crypto';

dotenv.config();

/**
 * Environment configuration schema.
 * Validates all required environment variables at startup.
 * Fails fast with descriptive errors if misconfigured.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // Redis (optional for dev — falls back to in-memory)
  REDIS_URL: z.string().optional().default(''),

  // JWT RSA keys (auto-generated for dev if empty)
  JWT_PRIVATE_KEY: z.string().optional().default(''),
  JWT_PUBLIC_KEY: z.string().optional().default(''),
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY_DAYS: z.coerce.number().default(7),

  // Encryption
  AES_ENCRYPTION_KEY: z.string().optional().default(''),
  HMAC_SECRET: z.string().optional().default(''),

  // Email
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('noreply@cryptoexchange.com'),

  // hCaptcha
  HCAPTCHA_SECRET: z.string().optional().default(''),

  // Frontend
  FRONTEND_URL: z.string().default('http://localhost:3000'),

  // CORS
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(JSON.stringify(parsed.error.flatten().fieldErrors, null, 2));
  process.exit(1);
}

const envData = parsed.data;

// Auto-generate dev keys if not provided
function generateDevKeys(): { privateKey: string; publicKey: string } {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { privateKey, publicKey };
}

let jwtPrivateKey = envData.JWT_PRIVATE_KEY;
let jwtPublicKey = envData.JWT_PUBLIC_KEY;

if (!jwtPrivateKey || !jwtPublicKey) {
  if (envData.NODE_ENV === 'production') {
    console.error('❌ JWT_PRIVATE_KEY and JWT_PUBLIC_KEY are required in production');
    process.exit(1);
  }
  console.warn('⚠️  JWT keys not set — auto-generating RSA key pair for development');
  const keys = generateDevKeys();
  jwtPrivateKey = keys.privateKey;
  jwtPublicKey = keys.publicKey;
}

// Auto-generate encryption keys for dev
let aesKey = envData.AES_ENCRYPTION_KEY;
if (!aesKey) {
  if (envData.NODE_ENV === 'production') {
    console.error('❌ AES_ENCRYPTION_KEY is required in production');
    process.exit(1);
  }
  aesKey = crypto.randomBytes(32).toString('hex');
  console.warn('⚠️  AES_ENCRYPTION_KEY not set — auto-generated for development');
}

let hmacSecret = envData.HMAC_SECRET;
if (!hmacSecret) {
  if (envData.NODE_ENV === 'production') {
    console.error('❌ HMAC_SECRET is required in production');
    process.exit(1);
  }
  hmacSecret = crypto.randomBytes(32).toString('hex');
  console.warn('⚠️  HMAC_SECRET not set — auto-generated for development');
}

/** Validated and enriched environment configuration */
export const env = {
  ...envData,
  JWT_PRIVATE_KEY: jwtPrivateKey,
  JWT_PUBLIC_KEY: jwtPublicKey,
  AES_ENCRYPTION_KEY: aesKey,
  HMAC_SECRET: hmacSecret,
  isDev: envData.NODE_ENV === 'development',
  isProd: envData.NODE_ENV === 'production',
  isTest: envData.NODE_ENV === 'test',
} as const;
