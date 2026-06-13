import { z } from 'zod';

export const adminListQuerySchema = z.object({
  q: z.string().trim().optional(),
  status: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const updateUserSchema = z.object({
  role: z.enum(['USER', 'ADMIN']).optional(),
  isVerified: z.boolean().optional(),
  isSuspended: z.boolean().optional(),
});

export const updateWalletSchema = z.object({
  inrBalance: z.coerce.number().finite().min(0).optional(),
  usdtBalance: z.coerce.number().finite().min(0).optional(),
  naviTokenBalance: z.coerce.number().finite().min(0).optional(),
});

export const adjustWalletSchema = z.object({
  wallet: z.enum(['inr', 'usdt', 'token']),
  amount: z.coerce.number().finite().refine((value) => value !== 0, 'Amount cannot be zero'),
  reason: z.string().trim().min(3, 'Reason is required').max(180),
});

export const adminWithdrawalStatusSchema = z.object({
  status: z.enum(['PROCESSING', 'COMPLETED', 'REJECTED']),
  rejectionReason: z.string().trim().max(240).optional(),
});

export const adminConfirmDepositSchema = z.object({
  txHash: z.string().trim().min(6).max(120).optional(),
});

export const updateDepositQrSchema = z.object({
  qrDataUrl: z
    .string()
    .trim()
    .max(500000, 'QR image is too large')
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,/, 'Upload a PNG, JPG, or WebP QR image'),
});

export const updateHomeBannerSchema = z.object({
  bannerDataUrl: z
    .string()
    .trim()
    .max(3000000, 'Banner image is too large')
    .regex(/^data:image\/(png|jpeg|jpg|webp);base64,/, 'Upload a PNG, JPG, or WebP banner image'),
});

export const updateSupportLinkSchema = z.object({
  supportUrl: z
    .string()
    .trim()
    .min(5, 'Support link is required')
    .max(300)
    .regex(/^(https?:\/\/|mailto:|tel:)/, 'Use a valid https, mailto, or tel support link'),
  supportLabel: z.string().trim().min(2).max(80).optional(),
});
