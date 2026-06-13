import crypto from 'node:crypto';
import { Prisma } from '@prisma/client';
import prisma from '../../shared/db/prisma.js';
import {
  depositNetworks,
  depositPlans,
  type DepositNetwork,
  type DepositPlan,
} from './deposit.types.js';

const DEPOSIT_TTL_HOURS = 2;

export class DepositError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
    public code = 'DEPOSIT_ERROR'
  ) {
    super(message);
    this.name = 'DepositError';
  }
}

function generateDepositReference(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `NAVI-${datePart}-${randomPart}`;
}

function toDepositResponse(deposit: {
  id: string;
  reference: string;
  amountUsdt: Prisma.Decimal;
  rateInr: Prisma.Decimal;
  expectedInr: Prisma.Decimal;
  plan: string;
  network: string;
  depositAddress: string;
  status: string;
  txHash: string | null;
  submittedAt: Date | null;
  confirmedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}) {
  const network = deposit.network as DepositNetwork;

  return {
    id: deposit.id,
    reference: deposit.reference,
    amountUsdt: deposit.amountUsdt.toNumber(),
    rateInr: deposit.rateInr.toNumber(),
    expectedInr: deposit.expectedInr.toNumber(),
    plan: deposit.plan,
    network,
    networkLabel: depositNetworks[network]?.label ?? deposit.network,
    confirmationsRequired: depositNetworks[network]?.confirmations ?? 0,
    depositAddress: deposit.depositAddress,
    status: deposit.status,
    txHash: deposit.txHash,
    submittedAt: deposit.submittedAt?.toISOString() ?? null,
    confirmedAt: deposit.confirmedAt?.toISOString() ?? null,
    expiresAt: deposit.expiresAt.toISOString(),
    createdAt: deposit.createdAt.toISOString(),
    updatedAt: deposit.updatedAt.toISOString(),
  };
}

export async function getWallet(userId: string) {
  const wallet = await prisma.wallet.upsert({
    where: { userId },
    create: { userId },
    update: {},
  });

  return {
    inrBalance: wallet.inrBalance.toNumber(),
    usdtBalance: wallet.usdtBalance.toNumber(),
    naviTokenBalance: wallet.naviTokenBalance.toNumber(),
  };
}

export async function createDepositOrder(params: {
  userId: string;
  amountUsdt: number;
  plan: DepositPlan;
  network: DepositNetwork;
}) {
  const plan = depositPlans[params.plan];
  const network = depositNetworks[params.network];
  const amount = new Prisma.Decimal(params.amountUsdt.toFixed(6));
  const rate = new Prisma.Decimal(plan.rateInr);
  const expectedInr = amount.mul(rate);
  const expiresAt = new Date(Date.now() + DEPOSIT_TTL_HOURS * 60 * 60 * 1000);

  await prisma.wallet.upsert({
    where: { userId: params.userId },
    create: { userId: params.userId },
    update: {},
  });

  const deposit = await prisma.deposit.create({
    data: {
      userId: params.userId,
      reference: generateDepositReference(),
      amountUsdt: amount,
      rateInr: rate,
      expectedInr,
      plan: params.plan,
      network: params.network,
      depositAddress: network.address,
      expiresAt,
    },
  });

  return toDepositResponse(deposit);
}

export async function listDeposits(userId: string) {
  const deposits = await prisma.deposit.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return deposits.map(toDepositResponse);
}

export async function getDeposit(userId: string, depositId: string) {
  const deposit = await prisma.deposit.findFirst({
    where: { id: depositId, userId },
  });

  if (!deposit) {
    throw new DepositError('Deposit order not found', 404, 'DEPOSIT_NOT_FOUND');
  }

  return toDepositResponse(deposit);
}

export async function submitDepositTxHash(params: {
  userId: string;
  depositId: string;
  txHash: string;
}) {
  const deposit = await prisma.deposit.findFirst({
    where: { id: params.depositId, userId: params.userId },
  });

  if (!deposit) {
    throw new DepositError('Deposit order not found', 404, 'DEPOSIT_NOT_FOUND');
  }

  if (!['PENDING', 'AWAITING_CONFIRMATION'].includes(deposit.status)) {
    throw new DepositError('This deposit can no longer be updated');
  }

  if (deposit.expiresAt < new Date()) {
    await prisma.deposit.update({
      where: { id: deposit.id },
      data: { status: 'EXPIRED' },
    });
    throw new DepositError('This deposit order has expired. Please create a new one.');
  }

  const updated = await prisma.deposit.update({
    where: { id: deposit.id },
    data: {
      txHash: params.txHash,
      status: 'AWAITING_CONFIRMATION',
      submittedAt: new Date(),
    },
  });

  return toDepositResponse(updated);
}

export async function confirmDeposit(params: {
  actorRole: string;
  depositId: string;
  txHash?: string;
}) {
  const canConfirm = params.actorRole === 'ADMIN' || process.env['NODE_ENV'] !== 'production';

  if (!canConfirm) {
    throw new DepositError('Only admins can confirm deposits', 403, 'FORBIDDEN');
  }

  return prisma.$transaction(async (tx) => {
    const deposit = await tx.deposit.findUnique({
      where: { id: params.depositId },
    });

    if (!deposit) {
      throw new DepositError('Deposit order not found', 404, 'DEPOSIT_NOT_FOUND');
    }

    if (deposit.status === 'CONFIRMED') {
      return toDepositResponse(deposit);
    }

    if (deposit.status === 'EXPIRED' || deposit.expiresAt < new Date()) {
      throw new DepositError('Expired deposits cannot be confirmed');
    }

    await tx.wallet.upsert({
      where: { userId: deposit.userId },
      create: {
        userId: deposit.userId,
        inrBalance: deposit.expectedInr,
        usdtBalance: deposit.amountUsdt,
      },
      update: {
        inrBalance: { increment: deposit.expectedInr },
        usdtBalance: { increment: deposit.amountUsdt },
      },
    });

    const confirmed = await tx.deposit.update({
      where: { id: deposit.id },
      data: {
        status: 'CONFIRMED',
        txHash: params.txHash ?? deposit.txHash,
        confirmedAt: new Date(),
      },
    });

    return toDepositResponse(confirmed);
  });
}

export async function getDepositConfig() {
  const [qrSetting, homeBanner, supportUrl, supportLabel] = await Promise.all([
    prisma.appSetting.findUnique({
      where: { key: 'depositQrDataUrl' },
    }),
    prisma.appSetting.findUnique({
      where: { key: 'homeBannerDataUrl' },
    }),
    prisma.appSetting.findUnique({
      where: { key: 'supportUrl' },
    }),
    prisma.appSetting.findUnique({
      where: { key: 'supportLabel' },
    }),
  ]);

  return {
    plans: depositPlans,
    networks: depositNetworks,
    minAmountUsdt: 10,
    maxAmountUsdt: 100000,
    orderExpiresInHours: DEPOSIT_TTL_HOURS,
    paymentQrDataUrl: qrSetting?.value ?? null,
    homeBannerDataUrl: homeBanner?.value ?? null,
    supportUrl: supportUrl?.value ?? 'mailto:support@navipay.com',
    supportLabel: supportLabel?.value ?? 'support@navipay.com',
  };
}
