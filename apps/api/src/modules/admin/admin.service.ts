import { Prisma } from '@prisma/client';
import prisma from '../../shared/db/prisma.js';
import { confirmDeposit } from '../deposits/deposit.service.js';
import { updateWithdrawalStatus } from '../withdrawals/withdrawal.service.js';

export class AdminError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
    public code = 'ADMIN_ERROR'
  ) {
    super(message);
    this.name = 'AdminError';
  }
}

function asNumber(value: Prisma.Decimal | number | null | undefined) {
  if (value instanceof Prisma.Decimal) {
    return value.toNumber();
  }

  return value ?? 0;
}

function toUserResponse(user: {
  id: string;
  email: string;
  role: string;
  isVerified: boolean;
  isSuspended: boolean;
  isTwoFAEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  wallet: {
    inrBalance: Prisma.Decimal;
    usdtBalance: Prisma.Decimal;
    naviTokenBalance: Prisma.Decimal;
  } | null;
  _count?: {
    deposits: number;
    withdrawals: number;
    bankAccounts: number;
    sessions: number;
  };
}) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
    isSuspended: user.isSuspended,
    isTwoFAEnabled: user.isTwoFAEnabled,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    wallet: {
      inrBalance: asNumber(user.wallet?.inrBalance),
      usdtBalance: asNumber(user.wallet?.usdtBalance),
      naviTokenBalance: asNumber(user.wallet?.naviTokenBalance),
    },
    counts: user._count ?? {
      deposits: 0,
      withdrawals: 0,
      bankAccounts: 0,
    sessions: 0,
    },
  };
}

function toAuditLogResponse(log: {
  id: string;
  userId: string | null;
  action: string;
  ipAddress: string;
  userAgent: string;
  metadata: string | null;
  createdAt: Date;
  user?: { email: string } | null;
}) {
  return {
    id: log.id,
    userId: log.userId,
    userEmail: log.user?.email ?? null,
    action: log.action,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    metadata: log.metadata ? JSON.parse(log.metadata) : null,
    createdAt: log.createdAt.toISOString(),
  };
}

function toDepositResponse(deposit: {
  id: string;
  reference: string;
  amountUsdt: Prisma.Decimal;
  rateInr: Prisma.Decimal;
  expectedInr: Prisma.Decimal;
  plan: string;
  network: string;
  status: string;
  txHash: string | null;
  createdAt: Date;
  submittedAt: Date | null;
  confirmedAt: Date | null;
  user: { email: string };
}) {
  return {
    id: deposit.id,
    reference: deposit.reference,
    userEmail: deposit.user.email,
    amountUsdt: deposit.amountUsdt.toNumber(),
    rateInr: deposit.rateInr.toNumber(),
    expectedInr: deposit.expectedInr.toNumber(),
    plan: deposit.plan,
    network: deposit.network,
    status: deposit.status,
    txHash: deposit.txHash,
    createdAt: deposit.createdAt.toISOString(),
    submittedAt: deposit.submittedAt?.toISOString() ?? null,
    confirmedAt: deposit.confirmedAt?.toISOString() ?? null,
  };
}

function toWithdrawalResponse(withdrawal: {
  id: string;
  reference: string;
  walletType: string;
  withdrawalType: string;
  amountInr: Prisma.Decimal;
  tokenAmount: Prisma.Decimal | null;
  netAmountInr: Prisma.Decimal;
  status: string;
  requestedAt: Date;
  processedAt: Date | null;
  completedAt: Date | null;
  rejectedAt: Date | null;
  rejectionReason: string | null;
  user: { email: string };
  bankAccount: {
    payoutType: string;
    accountHolder: string | null;
    bankName: string | null;
    accountNumber: string | null;
    ifsc: string | null;
    upiPlatform: string | null;
    upiName: string | null;
    upiId: string | null;
  };
}) {
  return {
    id: withdrawal.id,
    reference: withdrawal.reference,
    userEmail: withdrawal.user.email,
    walletType: withdrawal.walletType,
    withdrawalType: withdrawal.withdrawalType,
    amountInr: withdrawal.amountInr.toNumber(),
    tokenAmount: withdrawal.tokenAmount?.toNumber() ?? null,
    netAmountInr: withdrawal.netAmountInr.toNumber(),
    status: withdrawal.status,
    requestedAt: withdrawal.requestedAt.toISOString(),
    processedAt: withdrawal.processedAt?.toISOString() ?? null,
    completedAt: withdrawal.completedAt?.toISOString() ?? null,
    rejectedAt: withdrawal.rejectedAt?.toISOString() ?? null,
    rejectionReason: withdrawal.rejectionReason,
    bankAccount: {
      payoutType: withdrawal.bankAccount.payoutType,
      accountHolder: withdrawal.bankAccount.accountHolder,
      bankName: withdrawal.bankAccount.bankName,
      accountNumberMasked: withdrawal.bankAccount.accountNumber
        ? `XXXX${withdrawal.bankAccount.accountNumber.slice(-4)}`
        : null,
      ifsc: withdrawal.bankAccount.ifsc,
      upiPlatform: withdrawal.bankAccount.upiPlatform,
      upiName: withdrawal.bankAccount.upiName,
      upiId: withdrawal.bankAccount.upiId,
    },
  };
}

export async function getAdminOverview() {
  const [
    users,
    deposits,
    withdrawals,
    pendingDeposits,
    pendingWithdrawals,
    suspendedUsers,
    wallets,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.deposit.count(),
    prisma.withdrawal.count(),
    prisma.deposit.count({ where: { status: { in: ['PENDING', 'AWAITING_CONFIRMATION'] } } }),
    prisma.withdrawal.count({ where: { status: { in: ['PENDING', 'PROCESSING'] } } }),
    prisma.user.count({ where: { isSuspended: true } }),
    prisma.wallet.findMany(),
  ]);

  const totals = wallets.reduce(
    (acc, wallet) => ({
      inrBalance: acc.inrBalance + wallet.inrBalance.toNumber(),
      usdtBalance: acc.usdtBalance + wallet.usdtBalance.toNumber(),
      naviTokenBalance: acc.naviTokenBalance + wallet.naviTokenBalance.toNumber(),
    }),
    { inrBalance: 0, usdtBalance: 0, naviTokenBalance: 0 }
  );

  return {
    users,
    deposits,
    withdrawals,
    pendingDeposits,
    pendingWithdrawals,
    suspendedUsers,
    walletTotals: totals,
  };
}

export async function listAdminUsers(params: { q?: string; limit?: number }) {
  const users = await prisma.user.findMany({
    where: params.q
      ? {
          OR: [
            { email: { contains: params.q } },
            { id: { contains: params.q } },
          ],
        }
      : undefined,
    include: {
      wallet: true,
      _count: {
        select: {
          deposits: true,
          withdrawals: true,
          bankAccounts: true,
          sessions: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: params.limit ?? 50,
  });

  return users.map(toUserResponse);
}

export async function updateAdminUser(params: {
  actorId: string;
  userId: string;
  role?: 'USER' | 'ADMIN';
  isVerified?: boolean;
  isSuspended?: boolean;
}) {
  if (params.actorId === params.userId && params.role === 'USER') {
    throw new AdminError('You cannot remove your own admin role', 400, 'SELF_ROLE_CHANGE');
  }

  if (params.actorId === params.userId && params.isSuspended) {
    throw new AdminError('You cannot suspend your own account', 400, 'SELF_SUSPEND');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: params.userId },
      data: {
        role: params.role,
        isVerified: params.isVerified,
        isSuspended: params.isSuspended,
      },
      include: {
        wallet: true,
        _count: {
          select: {
            deposits: true,
            withdrawals: true,
            bankAccounts: true,
            sessions: true,
          },
        },
      },
    });

    if (params.isSuspended === true) {
      await tx.session.deleteMany({ where: { userId: params.userId } });
    }

    await tx.auditLog.create({
      data: {
        userId: params.actorId,
        action: 'ADMIN_USER_UPDATE',
        ipAddress: 'admin-panel',
        userAgent: 'admin-panel',
        metadata: JSON.stringify({
          targetUserId: params.userId,
          role: params.role,
          isVerified: params.isVerified,
          isSuspended: params.isSuspended,
        }),
      },
    });

    return user;
  });

  return toUserResponse(updated);
}

export async function updateAdminWallet(params: {
  userId: string;
  inrBalance?: number;
  usdtBalance?: number;
  naviTokenBalance?: number;
}) {
  const wallet = await prisma.wallet.upsert({
    where: { userId: params.userId },
    create: {
      userId: params.userId,
      inrBalance: params.inrBalance ?? 0,
      usdtBalance: params.usdtBalance ?? 0,
      naviTokenBalance: params.naviTokenBalance ?? 0,
    },
    update: {
      inrBalance:
        params.inrBalance === undefined
          ? undefined
          : new Prisma.Decimal(params.inrBalance.toFixed(2)),
      usdtBalance:
        params.usdtBalance === undefined
          ? undefined
          : new Prisma.Decimal(params.usdtBalance.toFixed(6)),
      naviTokenBalance:
        params.naviTokenBalance === undefined
          ? undefined
          : new Prisma.Decimal(params.naviTokenBalance.toFixed(6)),
    },
  });

  return {
    inrBalance: wallet.inrBalance.toNumber(),
    usdtBalance: wallet.usdtBalance.toNumber(),
    naviTokenBalance: wallet.naviTokenBalance.toNumber(),
  };
}

export async function adjustAdminWallet(params: {
  actorId: string;
  userId: string;
  wallet: 'inr' | 'usdt' | 'token';
  amount: number;
  reason: string;
}) {
  const amount = new Prisma.Decimal(params.amount.toFixed(params.wallet === 'inr' ? 2 : 6));

  return prisma.$transaction(async (tx) => {
    await tx.wallet.upsert({
      where: { userId: params.userId },
      create: { userId: params.userId },
      update: {},
    });

    const field =
      params.wallet === 'inr'
        ? 'inrBalance'
        : params.wallet === 'usdt'
          ? 'usdtBalance'
          : 'naviTokenBalance';

    const update =
      params.amount > 0
        ? { [field]: { increment: amount } }
        : { [field]: { decrement: amount.abs() } };

    const updated = await tx.wallet.update({
      where: { userId: params.userId },
      data: update,
    });

    await tx.auditLog.create({
      data: {
        userId: params.actorId,
        action: 'ADMIN_WALLET_ADJUSTMENT',
        ipAddress: 'admin-panel',
        userAgent: 'admin-panel',
        metadata: JSON.stringify({
          targetUserId: params.userId,
          wallet: params.wallet,
          amount: params.amount,
          reason: params.reason,
        }),
      },
    });

    return {
      inrBalance: updated.inrBalance.toNumber(),
      usdtBalance: updated.usdtBalance.toNumber(),
      naviTokenBalance: updated.naviTokenBalance.toNumber(),
    };
  });
}

export async function listAdminAuditLogs(params: { limit?: number }) {
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { email: true } } },
    orderBy: { createdAt: 'desc' },
    take: params.limit ?? 50,
  });

  return logs.map(toAuditLogResponse);
}

export async function getAdminSettings() {
  const [depositQr, homeBanner, supportUrl, supportLabel] = await Promise.all([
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
    depositQrDataUrl: depositQr?.value ?? null,
    homeBannerDataUrl: homeBanner?.value ?? null,
    supportUrl: supportUrl?.value ?? 'mailto:support@navipay.com',
    supportLabel: supportLabel?.value ?? 'support@navipay.com',
  };
}

export async function updateDepositQr(params: { actorId: string; qrDataUrl: string }) {
  const setting = await prisma.$transaction(async (tx) => {
    const updated = await tx.appSetting.upsert({
      where: { key: 'depositQrDataUrl' },
      create: {
        key: 'depositQrDataUrl',
        value: params.qrDataUrl,
      },
      update: {
        value: params.qrDataUrl,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: params.actorId,
        action: 'ADMIN_DEPOSIT_QR_UPDATED',
        ipAddress: 'admin-panel',
        userAgent: 'admin-panel',
        metadata: JSON.stringify({ key: 'depositQrDataUrl' }),
      },
    });

    return updated;
  });

  return {
    depositQrDataUrl: setting.value,
  };
}

export async function updateHomeBanner(params: { actorId: string; bannerDataUrl: string }) {
  const setting = await prisma.$transaction(async (tx) => {
    const updated = await tx.appSetting.upsert({
      where: { key: 'homeBannerDataUrl' },
      create: {
        key: 'homeBannerDataUrl',
        value: params.bannerDataUrl,
      },
      update: {
        value: params.bannerDataUrl,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: params.actorId,
        action: 'ADMIN_HOME_BANNER_UPDATED',
        ipAddress: 'admin-panel',
        userAgent: 'admin-panel',
        metadata: JSON.stringify({ key: 'homeBannerDataUrl' }),
      },
    });

    return updated;
  });

  return {
    homeBannerDataUrl: setting.value,
  };
}

export async function updateSupportLink(params: {
  actorId: string;
  supportUrl: string;
  supportLabel?: string;
}) {
  const [urlSetting, labelSetting] = await prisma.$transaction(async (tx) => {
    const updatedUrl = await tx.appSetting.upsert({
      where: { key: 'supportUrl' },
      create: {
        key: 'supportUrl',
        value: params.supportUrl,
      },
      update: {
        value: params.supportUrl,
      },
    });

    const updatedLabel = await tx.appSetting.upsert({
      where: { key: 'supportLabel' },
      create: {
        key: 'supportLabel',
        value: params.supportLabel || params.supportUrl,
      },
      update: {
        value: params.supportLabel || params.supportUrl,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: params.actorId,
        action: 'ADMIN_SUPPORT_LINK_UPDATED',
        ipAddress: 'admin-panel',
        userAgent: 'admin-panel',
        metadata: JSON.stringify({ supportUrl: params.supportUrl }),
      },
    });

    return [updatedUrl, updatedLabel] as const;
  });

  return {
    supportUrl: urlSetting.value,
    supportLabel: labelSetting.value,
  };
}

export async function listAdminTransactions(params: { limit?: number }) {
  const [deposits, withdrawals, adjustments] = await Promise.all([
    prisma.deposit.findMany({
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: params.limit ?? 50,
    }),
    prisma.withdrawal.findMany({
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: params.limit ?? 50,
    }),
    prisma.auditLog.findMany({
      where: {
        action: 'ADMIN_WALLET_ADJUSTMENT',
      },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: params.limit ?? 50,
    }),
  ]);

  const depositRows = deposits.map((deposit) => ({
    id: deposit.id,
    type: 'DEPOSIT',
    userEmail: deposit.user.email,
    reference: deposit.reference,
    amount: deposit.expectedInr.toNumber(),
    assetAmount: `${deposit.amountUsdt.toNumber()} USDT`,
    status: deposit.status,
    proof: deposit.txHash,
    createdAt: deposit.createdAt.toISOString(),
  }));

  const withdrawalRows = withdrawals.map((withdrawal) => ({
    id: withdrawal.id,
    type: 'WITHDRAWAL',
    userEmail: withdrawal.user.email,
    reference: withdrawal.reference,
    amount: withdrawal.netAmountInr.toNumber(),
    assetAmount: withdrawal.tokenAmount ? `${withdrawal.tokenAmount.toNumber()} PT` : 'INR',
    status: withdrawal.status,
    proof: withdrawal.rejectionReason,
    createdAt: withdrawal.createdAt.toISOString(),
  }));

  const adjustmentRows = adjustments.map((log) => {
    const metadata = log.metadata ? JSON.parse(log.metadata) : {};
    return {
      id: log.id,
      type: Number(metadata.amount ?? 0) >= 0 ? 'MANUAL_CREDIT' : 'MANUAL_DEBIT',
      userEmail: log.user?.email ?? 'Admin',
      reference: metadata.reason ?? log.action,
      amount: Number(metadata.amount ?? 0),
      assetAmount: String(metadata.wallet ?? 'wallet').toUpperCase(),
      status: 'POSTED',
      proof: metadata.reason ?? null,
      createdAt: log.createdAt.toISOString(),
    };
  });

  return [...depositRows, ...withdrawalRows, ...adjustmentRows]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, params.limit ?? 100);
}

export async function listAdminDeposits(params: { status?: string; limit?: number }) {
  const deposits = await prisma.deposit.findMany({
    where: params.status ? { status: params.status } : undefined,
    include: { user: { select: { email: true } } },
    orderBy: { createdAt: 'desc' },
    take: params.limit ?? 50,
  });

  return deposits.map(toDepositResponse);
}

export async function adminConfirmDeposit(params: { depositId: string; txHash?: string }) {
  return confirmDeposit({
    actorRole: 'ADMIN',
    depositId: params.depositId,
    txHash: params.txHash,
  });
}

export async function listAdminWithdrawals(params: { status?: string; limit?: number }) {
  const withdrawals = await prisma.withdrawal.findMany({
    where: params.status ? { status: params.status } : undefined,
    include: {
      user: { select: { email: true } },
      bankAccount: true,
    },
    orderBy: { createdAt: 'desc' },
    take: params.limit ?? 50,
  });

  return withdrawals.map(toWithdrawalResponse);
}

export async function adminUpdateWithdrawal(params: {
  withdrawalId: string;
  status: 'PROCESSING' | 'COMPLETED' | 'REJECTED';
  rejectionReason?: string;
}) {
  return updateWithdrawalStatus({
    actorRole: 'ADMIN',
    withdrawalId: params.withdrawalId,
    status: params.status,
    rejectionReason: params.rejectionReason,
  });
}
