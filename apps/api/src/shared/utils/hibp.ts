import crypto from 'node:crypto';
import { logger } from './logger.js';

/**
 * Check if a password has been exposed in known data breaches
 * using the HaveIBeenPwned k-anonymity API.
 *
 * Only the first 5 characters of the SHA-1 hash are sent to the API,
 * ensuring the full password is never exposed. This is safe and free.
 *
 * @param password - The plaintext password to check
 * @returns True if the password has been found in breaches (compromised)
 */
export async function isPasswordCompromised(
  password: string
): Promise<boolean> {
  try {
    const sha1 = crypto
      .createHash('sha1')
      .update(password)
      .digest('hex')
      .toUpperCase();

    const prefix = sha1.substring(0, 5);
    const suffix = sha1.substring(5);

    const response = await fetch(
      `https://api.pwnedpasswords.com/range/${prefix}`,
      {
        headers: {
          'User-Agent': 'CryptoExchange-PasswordCheck',
        },
      }
    );

    if (!response.ok) {
      logger.warn(
        { status: response.status },
        'HIBP API returned non-200 status — skipping check'
      );
      return false; // Fail open — don't block registration if API is down
    }

    const body = await response.text();
    const lines = body.split('\n');

    for (const line of lines) {
      const [hashSuffix] = line.split(':');
      if (hashSuffix?.trim() === suffix) {
        return true; // Password found in breach database
      }
    }

    return false;
  } catch (error) {
    logger.warn({ error }, 'HIBP API check failed — skipping');
    return false; // Fail open
  }
}
