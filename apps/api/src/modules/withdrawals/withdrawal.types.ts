import { z } from 'zod';

export const withdrawalRates = {
  standard: {
    label: 'Standard',
    rateInr: 95.69,
    processingWindow: '2-24 business hours',
  },
  cdm: {
    label: 'CDM Withdrawal',
    rateInr: 95.69,
    processingWindow: 'Same business day',
  },
} as const;

export type WithdrawalType = keyof typeof withdrawalRates;
export type WithdrawalWalletType = 'inr' | 'token';

export const createBankAccountSchema = z.discriminatedUnion('payoutType', [
  z.object({
    payoutType: z.literal('BANK'),
    accountHolder: z.string().trim().min(2, 'Account holder name is required').max(80),
    bankName: z.string().trim().min(2, 'Bank name is required').max(80),
    accountNumber: z
      .string()
      .trim()
      .min(6, 'Account number is too short')
      .max(24, 'Account number is too long')
      .regex(/^[0-9]+$/, 'Account number must contain only digits'),
    ifsc: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Enter a valid IFSC code'),
    isDefault: z.boolean().optional(),
  }),
  z.object({
    payoutType: z.literal('UPI'),
    upiPlatform: z.string().trim().min(2, 'UPI platform is required').max(50),
    upiName: z.string().trim().min(2, 'Name on UPI is required').max(80),
    upiId: z
      .string()
      .trim()
      .toLowerCase()
      .min(5, 'UPI ID is too short')
      .max(80, 'UPI ID is too long')
      .regex(/^[a-z0-9.\-_]{2,}@[a-z]{2,}$/, 'Enter a valid UPI ID'),
    isDefault: z.boolean().optional(),
  }),
]);

export const createWithdrawalSchema = z.object({
  walletType: z.enum(['inr', 'token']),
  withdrawalType: z.enum(['standard', 'cdm']),
  bankAccountId: z.string().uuid('Select a valid bank account'),
  amountInr: z.coerce
    .number()
    .finite('Amount must be a valid number')
    .min(500, 'Minimum withdrawal is ₹500')
    .max(1000000, 'Maximum withdrawal is ₹10,00,000'),
});

export const updateWithdrawalStatusSchema = z.object({
  status: z.enum(['PROCESSING', 'COMPLETED', 'REJECTED']),
  rejectionReason: z.string().trim().max(240).optional(),
});
