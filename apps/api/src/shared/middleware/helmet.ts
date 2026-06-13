import type { FastifyInstance } from 'fastify';
import helmet from '@fastify/helmet';

/**
 * Register Helmet security headers on the Fastify instance.
 * Configures strict Content-Security-Policy and all required
 * security headers for a financial platform.
 */
export async function registerHelmet(app: FastifyInstance): Promise<void> {
  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://hcaptcha.com', 'https://*.hcaptcha.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://hcaptcha.com', 'https://*.hcaptcha.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        connectSrc: ["'self'", 'https://hcaptcha.com', 'https://*.hcaptcha.com'],
        frameSrc: ["'self'", 'https://hcaptcha.com', 'https://*.hcaptcha.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    // Strict-Transport-Security: max-age=31536000; includeSubDomains
    strictTransportSecurity: {
      maxAge: 31536000,
      includeSubDomains: true,
    },
    // X-Frame-Options: DENY
    frameguard: { action: 'deny' },
    // X-Content-Type-Options: nosniff
    noSniff: true,
    // Referrer-Policy: strict-origin-when-cross-origin
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Permissions-Policy: restrict all
    permissionsPolicy: {
      features: {
        geolocation: [],
        microphone: [],
        camera: [],
      },
    },
  });
}
