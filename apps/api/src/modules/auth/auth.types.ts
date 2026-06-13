import { z } from 'zod';

/**
 * Server-side registration validation schema.
 * Enforces all password complexity rules and input sanitization.
 */
export const registerSchema = z
  .object({
    email: z
      .string()
      .email('Invalid email address')
      .max(255, 'Email must be at most 255 characters')
      .transform((val) => val.toLowerCase().trim()),
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be at most 80 characters')
      .optional()
      .or(z.literal('')),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one digit')
      .regex(
        /[^A-Za-z0-9]/,
        'Password must contain at least one special character'
      ),
    confirmPassword: z.string(),
    phoneNumber: z
      .string()
      .regex(
        /^\+[1-9]\d{1,14}$/,
        'Phone number must be in E.164 format (e.g., +91XXXXXXXXXX)'
      ),
    referralCode: z
      .string()
      .regex(/^[A-Za-z0-9]{8}$/, 'Referral code must be 8 alphanumeric characters')
      .optional()
      .or(z.literal('')),
    hCaptchaToken: z.string().optional(),
    website: z.string().optional(), // Honeypot field
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

/**
 * Server-side login validation schema.
 */
export const loginSchema = z.object({
  email: z
    .string()
    .email('Invalid email address')
    .max(255)
    .transform((val) => val.toLowerCase().trim()),
  password: z.string().min(1, 'Password is required'),
  hCaptchaToken: z.string().optional(),
  website: z.string().optional(), // Honeypot field
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must be at most 80 characters'),
  avatarSeed: z.string().trim().max(80).optional(),
});

/** Inferred types from Zod schemas */
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Session info passed to service methods */
export interface RequestMeta {
  ip: string;
  userAgent: string;
}
