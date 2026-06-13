import { z } from 'zod';

export const depositPlans = {
  standard: {
    label: 'Standard',
    rateInr: 95.69,
    usage: 'UPI / Bank withdrawal',
  },
  cdm: {
    label: 'CDM Rate',
    rateInr: 95.69,
    usage: 'Cash withdrawal',
  },
} as const;

export const depositNetworks = {
  TRC20: {
    label: 'TRC20 (Tron Network)',
    address: 'TQnaviPayDemoDepositWallet9zX6p2Jw3Q',
    confirmations: 20,
  },
  BEP20: {
    label: 'BEP20 (BNB Smart Chain)',
    address: '0x4A7d9F2A5f0E9cB53B1c07d2f4a8D2C173C2dE10',
    confirmations: 15,
  },
  ERC20: {
    label: 'ERC20 (Ethereum Network)',
    address: '0x8a7c6E2Cb65E6f7B2cF9A14c3f1D9B2E1a0F81A3',
    confirmations: 12,
  },
} as const;

export type DepositPlan = keyof typeof depositPlans;
export type DepositNetwork = keyof typeof depositNetworks;

export const createDepositSchema = z.object({
  amountUsdt: z.coerce
    .number()
    .finite('Amount must be a valid number')
    .min(10, 'Minimum deposit is 10 USDT')
    .max(100000, 'Maximum deposit is 100,000 USDT'),
  plan: z.enum(['standard', 'cdm']),
  network: z.enum(['TRC20', 'BEP20', 'ERC20']),
});

export const submitTxHashSchema = z.object({
  txHash: z
    .string()
    .trim()
    .min(12, 'Transaction hash is too short')
    .max(120, 'Transaction hash is too long')
    .regex(/^[A-Za-z0-9:_-]+$/, 'Transaction hash contains invalid characters'),
});

export const confirmDepositSchema = z.object({
  txHash: submitTxHashSchema.shape.txHash.optional(),
});
