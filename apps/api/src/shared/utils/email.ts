import { Resend } from 'resend';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let resendClient: Resend | null = null;

if (env.RESEND_API_KEY) {
  resendClient = new Resend(env.RESEND_API_KEY);
}

/**
 * Send an email verification link to a newly registered user.
 *
 * @param to - Recipient email address
 * @param token - The verification token
 * @param userId - The user's ID (for the verification URL)
 */
export async function sendVerificationEmail(
  to: string,
  token: string,
  userId: string
): Promise<void> {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}&uid=${userId}`;

  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e1a; color: #e2e8f0; padding: 40px; border-radius: 12px;">
      <h1 style="color: #22d3ee; font-size: 24px; margin-bottom: 8px;">Verify Your Email</h1>
      <p style="color: #94a3b8; font-size: 16px; line-height: 1.6;">
        Welcome to CryptoExchange! Click the button below to verify your email address.
      </p>
      <a href="${verifyUrl}" 
         style="display: inline-block; margin: 24px 0; padding: 14px 32px; background: linear-gradient(135deg, #06b6d4, #3b82f6); color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
        Verify Email Address
      </a>
      <p style="color: #64748b; font-size: 14px;">
        This link expires in 24 hours. If you didn't create an account, please ignore this email.
      </p>
      <hr style="border: none; border-top: 1px solid #1e293b; margin: 24px 0;" />
      <p style="color: #475569; font-size: 12px;">
        CryptoExchange — Secure Digital Asset Trading
      </p>
    </div>
  `;

  if (resendClient) {
    try {
      await resendClient.emails.send({
        from: env.EMAIL_FROM,
        to,
        subject: 'Verify your CryptoExchange account',
        html,
      });
      logger.info({ to, userId }, 'Verification email sent');
    } catch (error) {
      logger.error({ error, to, userId }, 'Failed to send verification email');
    }
  } else {
    logger.info(
      { to, userId, verifyUrl },
      '📧 [DEV] Verification email (no Resend key configured)'
    );
  }
}

/**
 * Send a login notification email with IP and device info.
 *
 * @param to - Recipient email address
 * @param ip - Login IP address
 * @param userAgent - Login device user agent
 * @param timestamp - Login timestamp
 */
export async function sendLoginNotification(
  to: string,
  ip: string,
  userAgent: string,
  timestamp: Date
): Promise<void> {
  const html = `
    <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e1a; color: #e2e8f0; padding: 40px; border-radius: 12px;">
      <h1 style="color: #22d3ee; font-size: 24px; margin-bottom: 8px;">New Login Detected</h1>
      <p style="color: #94a3b8; font-size: 16px; line-height: 1.6;">
        A new login to your CryptoExchange account was detected.
      </p>
      <div style="background: #111827; padding: 20px; border-radius: 8px; margin: 16px 0;">
        <p style="margin: 4px 0; color: #cbd5e1;"><strong>IP Address:</strong> ${ip}</p>
        <p style="margin: 4px 0; color: #cbd5e1;"><strong>Device:</strong> ${userAgent.substring(0, 100)}</p>
        <p style="margin: 4px 0; color: #cbd5e1;"><strong>Time:</strong> ${timestamp.toISOString()}</p>
      </div>
      <p style="color: #f87171; font-size: 14px;">
        If this wasn't you, please secure your account immediately.
      </p>
      <hr style="border: none; border-top: 1px solid #1e293b; margin: 24px 0;" />
      <p style="color: #475569; font-size: 12px;">
        CryptoExchange — Secure Digital Asset Trading
      </p>
    </div>
  `;

  if (resendClient) {
    try {
      await resendClient.emails.send({
        from: env.EMAIL_FROM,
        to,
        subject: 'New login to your CryptoExchange account',
        html,
      });
      logger.info({ to, ip }, 'Login notification email sent');
    } catch (error) {
      logger.error({ error, to }, 'Failed to send login notification email');
    }
  } else {
    logger.info(
      { to, ip, userAgent: userAgent.substring(0, 60) },
      '📧 [DEV] Login notification email (no Resend key configured)'
    );
  }
}
