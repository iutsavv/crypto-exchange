import * as crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../../shared/db/prisma.js';
import { withdrawalRates, type WithdrawalWalletType } from './withdrawal.types.js';

export class WithdrawalError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
    public code = 'WITHDRAWAL_ERROR'
  ) {
    super(message);
    this.name = 'WithdrawalError';
  }
}

function generateWithdrawalReference(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `WD-${datePart}-${randomPart}`;
}

function maskAccountNumber(accountNumber: string): string {
  const suffix = accountNumber.slice(-4);
  return `XXXX${suffix}`;
}

function toBankAccountResponse(account: {
  id: string;
  payoutType: string;
  accountHolder: string | null;
  bankName: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  upiPlatform: string | null;
  upiName: string | null;
  upiId: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: account.id,
    payoutType: account.payoutType,
    accountHolder: account.accountHolder,
    bankName: account.bankName,
    accountNumberMasked: account.accountNumber ? maskAccountNumber(account.accountNumber) : null,
    ifsc: account.ifsc,
    upiPlatform: account.upiPlatform,
    upiName: account.upiName,
    upiId: account.upiId,
    isDefault: account.isDefault,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}

function toWithdrawalResponse(withdrawal: {
  id: string;
  reference: string;
  walletType: string;
  withdrawalType: string;
  amountInr: Prisma.Decimal;
  tokenAmount: Prisma.Decimal | null;
  rateInr: Prisma.Decimal;
  feeInr: Prisma.Decimal;
  netAmountInr: Prisma.Decimal;
  status: string;
  requestedAt: Date;
  processedAt: Date | null;
  completedAt: Date | null;
  rejectedAt: Date | null;
  rejectionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  bankAccount?: {
    id: string;
    payoutType: string;
    accountHolder: string | null;
    bankName: string | null;
    accountNumber: string | null;
    ifsc: string | null;
    upiPlatform: string | null;
    upiName: string | null;
    upiId: string | null;
    isDefault: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
}) {
  const withdrawalType = withdrawal.withdrawalType as keyof typeof withdrawalRates;

  return {
    id: withdrawal.id,
    reference: withdrawal.reference,
    walletType: withdrawal.walletType,
    withdrawalType,
    withdrawalTypeLabel: withdrawalRates[withdrawalType]?.label ?? withdrawal.withdrawalType,
    amountInr: withdrawal.amountInr.toNumber(),
    tokenAmount: withdrawal.tokenAmount?.toNumber() ?? null,
    rateInr: withdrawal.rateInr.toNumber(),
    feeInr: withdrawal.feeInr.toNumber(),
    netAmountInr: withdrawal.netAmountInr.toNumber(),
    status: withdrawal.status,
    requestedAt: withdrawal.requestedAt.toISOString(),
    processedAt: withdrawal.processedAt?.toISOString() ?? null,
    completedAt: withdrawal.completedAt?.toISOString() ?? null,
    rejectedAt: withdrawal.rejectedAt?.toISOString() ?? null,
    rejectionReason: withdrawal.rejectionReason,
    createdAt: withdrawal.createdAt.toISOString(),
    updatedAt: withdrawal.updatedAt.toISOString(),
    bankAccount: withdrawal.bankAccount
      ? toBankAccountResponse(withdrawal.bankAccount)
      : null,
  };
}

export async function listBankAccounts(userId: string) {
  const accounts = await prisma.bankAccount.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });

  return accounts.map(toBankAccountResponse);
}

export async function createBankAccount(params: {
  userId: string;
  payoutType: 'BANK' | 'UPI';
  accountHolder?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  upiPlatform?: string;
  upiName?: string;
  upiId?: string;
  isDefault?: boolean;
}) {
  const shouldDefault =
    params.isDefault ||
    (await prisma.bankAccount.count({ where: { userId: params.userId } })) === 0;

  return prisma.$transaction(async (tx) => {
    if (shouldDefault) {
      await tx.bankAccount.updateMany({
        where: { userId: params.userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const account = await tx.bankAccount.create({
      data: {
        userId: params.userId,
        payoutType: params.payoutType,
        accountHolder: params.accountHolder,
        bankName: params.bankName,
        accountNumber: params.accountNumber,
        ifsc: params.ifsc,
        upiPlatform: params.upiPlatform,
        upiName: params.upiName,
        upiId: params.upiId,
        isDefault: shouldDefault,
      },
    });

    return toBankAccountResponse(account);
  });
}

export async function listWithdrawals(userId: string) {
  const withdrawals = await prisma.withdrawal.findMany({
    where: { userId },
    include: { bankAccount: true },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return withdrawals.map(toWithdrawalResponse);
}

export async function createWithdrawal(params: {
  userId: string;
  walletType: WithdrawalWalletType;
  withdrawalType: keyof typeof withdrawalRates;
  bankAccountId: string;
  amountInr: number;
}) {
  const rate = new Prisma.Decimal(withdrawalRates[params.withdrawalType].rateInr);
  const amountInr = new Prisma.Decimal(params.amountInr.toFixed(2));
  const feeInr = new Prisma.Decimal(0);
  const netAmountInr = amountInr.sub(feeInr);
  const tokenAmount = params.walletType === 'token' ? amountInr.div(rate) : null;

  return prisma.$transaction(async (tx) => {
    const bankAccount = await tx.bankAccount.findFirst({
      where: { id: params.bankAccountId, userId: params.userId },
    });

    if (!bankAccount) {
      throw new WithdrawalError('Bank account not found', 404, 'BANK_ACCOUNT_NOT_FOUND');
    }

    await tx.wallet.upsert({
      where: { userId: params.userId },
      create: { userId: params.userId },
      update: {},
    });

    const walletUpdate =
      params.walletType === 'inr'
        ? await tx.wallet.updateMany({
            where: {
              userId: params.userId,
              inrBalance: { gte: amountInr },
            },
            data: {
              inrBalance: { decrement: amountInr },
            },
          })
        : await tx.wallet.updateMany({
            where: {
              userId: params.userId,
              naviTokenBalance: { gte: tokenAmount ?? new Prisma.Decimal(0) },
            },
            data: {
              naviTokenBalance: { decrement: tokenAmount ?? new Prisma.Decimal(0) },
            },
          });

    if (walletUpdate.count !== 1) {
      throw new WithdrawalError('Insufficient withdrawable balance', 400, 'INSUFFICIENT_BALANCE');
    }

    const withdrawal = await tx.withdrawal.create({
      data: {
        userId: params.userId,
        bankAccountId: bankAccount.id,
        reference: generateWithdrawalReference(),
        walletType: params.walletType,
        withdrawalType: params.withdrawalType,
        amountInr,
        tokenAmount,
        rateInr: rate,
        feeInr,
        netAmountInr,
      },
      include: { bankAccount: true },
    });

    return toWithdrawalResponse(withdrawal);
  });
}

export async function updateWithdrawalStatus(params: {
  actorRole: string;
  withdrawalId: string;
  status: 'PROCESSING' | 'COMPLETED' | 'REJECTED';
  rejectionReason?: string;
}) {
  const canUpdate = params.actorRole === 'ADMIN' || process.env['NODE_ENV'] !== 'production';

  if (!canUpdate) {
    throw new WithdrawalError('Only admins can update withdrawals', 403, 'FORBIDDEN');
  }

  return prisma.$transaction(async (tx) => {
    const withdrawal = await tx.withdrawal.findUnique({
      where: { id: params.withdrawalId },
      include: { bankAccount: true },
    });

    if (!withdrawal) {
      throw new WithdrawalError('Withdrawal not found', 404, 'WITHDRAWAL_NOT_FOUND');
    }

    if (['COMPLETED', 'REJECTED'].includes(withdrawal.status)) {
      return toWithdrawalResponse(withdrawal);
    }

    if (params.status === 'REJECTED') {
      if (!params.rejectionReason) {
        throw new WithdrawalError('Rejection reason is required');
      }

      if (withdrawal.walletType === 'inr') {
        await tx.wallet.update({
          where: { userId: withdrawal.userId },
          data: { inrBalance: { increment: withdrawal.amountInr } },
        });
      } else if (withdrawal.tokenAmount) {
        await tx.wallet.update({
          where: { userId: withdrawal.userId },
          data: { naviTokenBalance: { increment: withdrawal.tokenAmount } },
        });
      }
    }

    const updated = await tx.withdrawal.update({
      where: { id: withdrawal.id },
      data: {
        status: params.status,
        processedAt: params.status === 'PROCESSING' ? new Date() : withdrawal.processedAt,
        completedAt: params.status === 'COMPLETED' ? new Date() : null,
        rejectedAt: params.status === 'REJECTED' ? new Date() : null,
        rejectionReason: params.status === 'REJECTED' ? params.rejectionReason : null,
      },
      include: { bankAccount: true },
    });

    return toWithdrawalResponse(updated);
  });
}

export function getWithdrawalConfig() {
  return {
    rates: withdrawalRates,
    minAmountInr: 500,
    maxAmountInr: 1000000,
    feeInr: 0,
  };
}
