import pino from 'pino';
import { env } from '../config/env.js';

/**
 * Structured JSON logger using Pino.
 * Redacts sensitive fields (password, token, phoneNumber, etc.)
 * to prevent accidental leakage in logs.
 *
 * In development, uses pino-pretty for human-readable output.
 * In production, outputs JSON for log aggregation systems.
 */
export const logger = pino({
  level: env.isDev ? 'debug' : 'info',
  redact: {
    paths: [
      'password',
      'confirmPassword',
      'passwordHash',
      'refreshToken',
      'accessToken',
      'token',
      'phoneNumber',
      'phoneEncrypted',
      'twoFASecret',
      'req.headers.authorization',
      'req.headers.cookie',
    ],
    censor: '[REDACTED]',
  },
  ...(env.isDev
    ? {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:HH:MM:ss.l',
            ignore: 'pid,hostname',
          },
        },
      }
    : {}),
});

export default logger;
