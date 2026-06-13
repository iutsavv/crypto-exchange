import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  adjustWalletSchema,
  adminConfirmDepositSchema,
  adminListQuerySchema,
  adminWithdrawalStatusSchema,
  updateDepositQrSchema,
  updateHomeBannerSchema,
  updateSupportLinkSchema,
  updateUserSchema,
  updateWalletSchema,
} from './admin.types.js';
import {
  AdminError,
  adjustAdminWallet,
  adminConfirmDeposit,
  adminUpdateWithdrawal,
  getAdminOverview,
  getAdminSettings,
  listAdminAuditLogs,
  listAdminDeposits,
  listAdminTransactions,
  listAdminUsers,
  listAdminWithdrawals,
  updateAdminUser,
  updateAdminWallet,
  updateDepositQr,
  updateHomeBanner,
  updateSupportLink,
} from './admin.service.js';

function requireAdmin(request: FastifyRequest) {
  if (!request.user?.sub) {
    throw new AdminError('Authentication required', 401, 'UNAUTHORIZED');
  }

  if (request.user.role !== 'ADMIN') {
    throw new AdminError('Admin access required', 403, 'FORBIDDEN');
  }

  return request.user;
}

export async function adminOverviewController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const overview = await getAdminOverview();
    void reply.status(200).send({ success: true, data: overview });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUsersController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const query = adminListQuerySchema.parse(request.query);
    const users = await listAdminUsers({ q: query.q, limit: query.limit });
    void reply.status(200).send({ success: true, data: users });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateUserController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const admin = requireAdmin(request);
    const { id } = request.params as { id: string };
    const parsed = updateUserSchema.parse(request.body);
    const user = await updateAdminUser({
      actorId: admin.sub,
      userId: id,
      role: parsed.role,
      isVerified: parsed.isVerified,
      isSuspended: parsed.isSuspended,
    });
    void reply.status(200).send({ success: true, data: user });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminAdjustWalletController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const admin = requireAdmin(request);
    const { id } = request.params as { id: string };
    const parsed = adjustWalletSchema.parse(request.body);
    const wallet = await adjustAdminWallet({
      actorId: admin.sub,
      userId: id,
      wallet: parsed.wallet,
      amount: parsed.amount,
      reason: parsed.reason,
    });
    void reply.status(200).send({ success: true, data: wallet });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateWalletController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const { id } = request.params as { id: string };
    const parsed = updateWalletSchema.parse(request.body);
    const wallet = await updateAdminWallet({
      userId: id,
      inrBalance: parsed.inrBalance,
      usdtBalance: parsed.usdtBalance,
      naviTokenBalance: parsed.naviTokenBalance,
    });
    void reply.status(200).send({ success: true, data: wallet });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminDepositsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const query = adminListQuerySchema.parse(request.query);
    const deposits = await listAdminDeposits({ status: query.status, limit: query.limit });
    void reply.status(200).send({ success: true, data: deposits });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminConfirmDepositController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const { id } = request.params as { id: string };
    const parsed = adminConfirmDepositSchema.parse(request.body ?? {});
    const deposit = await adminConfirmDeposit({ depositId: id, txHash: parsed.txHash });
    void reply.status(200).send({ success: true, data: deposit });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminWithdrawalsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const query = adminListQuerySchema.parse(request.query);
    const withdrawals = await listAdminWithdrawals({ status: query.status, limit: query.limit });
    void reply.status(200).send({ success: true, data: withdrawals });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminAuditLogsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const query = adminListQuerySchema.parse(request.query);
    const logs = await listAdminAuditLogs({ limit: query.limit });
    void reply.status(200).send({ success: true, data: logs });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminSettingsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const settings = await getAdminSettings();
    void reply.status(200).send({ success: true, data: settings });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateDepositQrController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const admin = requireAdmin(request);
    const parsed = updateDepositQrSchema.parse(request.body);
    const settings = await updateDepositQr({
      actorId: admin.sub,
      qrDataUrl: parsed.qrDataUrl,
    });
    void reply.status(200).send({ success: true, data: settings });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateHomeBannerController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const admin = requireAdmin(request);
    const parsed = updateHomeBannerSchema.parse(request.body);
    const settings = await updateHomeBanner({
      actorId: admin.sub,
      bannerDataUrl: parsed.bannerDataUrl,
    });
    void reply.status(200).send({ success: true, data: settings });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateSupportLinkController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const admin = requireAdmin(request);
    const parsed = updateSupportLinkSchema.parse(request.body);
    const settings = await updateSupportLink({
      actorId: admin.sub,
      supportUrl: parsed.supportUrl,
      supportLabel: parsed.supportLabel,
    });
    void reply.status(200).send({ success: true, data: settings });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminTransactionsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const query = adminListQuerySchema.parse(request.query);
    const transactions = await listAdminTransactions({ limit: query.limit });
    void reply.status(200).send({ success: true, data: transactions });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

export async function adminUpdateWithdrawalController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    requireAdmin(request);
    const { id } = request.params as { id: string };
    const parsed = adminWithdrawalStatusSchema.parse(request.body);
    const withdrawal = await adminUpdateWithdrawal({
      withdrawalId: id,
      status: parsed.status,
      rejectionReason: parsed.rejectionReason,
    });
    void reply.status(200).send({ success: true, data: withdrawal });
  } catch (error) {
    handleAdminError(error, reply);
  }
}

function handleAdminError(error: unknown, reply: FastifyReply): void {
  if (error instanceof AdminError) {
    void reply.status(error.statusCode).send({
      success: false,
      error: { code: error.code, message: error.message },
    });
    return;
  }

  throw error;
}
