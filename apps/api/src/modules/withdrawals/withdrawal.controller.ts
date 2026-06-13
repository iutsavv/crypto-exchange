import { Prisma } from '@prisma/client';
import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  createBankAccountSchema,
  createWithdrawalSchema,
  updateWithdrawalStatusSchema,
} from './withdrawal.types.js';
import {
  createBankAccount,
  createWithdrawal,
  getWithdrawalConfig,
  listBankAccounts,
  listWithdrawals,
  updateWithdrawalStatus,
  WithdrawalError,
} from './withdrawal.service.js';

function requireUser(request: FastifyRequest) {
  if (!request.user?.sub) {
    throw new WithdrawalError('Authentication required', 401, 'UNAUTHORIZED');
  }

  return request.user;
}

export async function withdrawalConfigController(
  _request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  void reply.status(200).send({
    success: true,
    data: getWithdrawalConfig(),
  });
}

export async function listBankAccountsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const accounts = await listBankAccounts(user.sub);

    void reply.status(200).send({
      success: true,
      data: accounts,
    });
  } catch (error) {
    handleWithdrawalError(error, reply);
  }
}

export async function createBankAccountController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const parsed = createBankAccountSchema.parse(request.body);
    const account =
      parsed.payoutType === 'UPI'
        ? await createBankAccount({
            userId: user.sub,
            payoutType: 'UPI',
            upiPlatform: parsed.upiPlatform,
            upiName: parsed.upiName,
            upiId: parsed.upiId,
            isDefault: parsed.isDefault,
          })
        : await createBankAccount({
            userId: user.sub,
            payoutType: 'BANK',
            accountHolder: parsed.accountHolder,
            bankName: parsed.bankName,
            accountNumber: parsed.accountNumber,
            ifsc: parsed.ifsc,
            isDefault: parsed.isDefault,
          });

    void reply.status(201).send({
      success: true,
      data: account,
    });
  } catch (error) {
    handleWithdrawalError(error, reply);
  }
}

export async function listWithdrawalsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const withdrawals = await listWithdrawals(user.sub);

    void reply.status(200).send({
      success: true,
      data: withdrawals,
    });
  } catch (error) {
    handleWithdrawalError(error, reply);
  }
}

export async function createWithdrawalController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const parsed = createWithdrawalSchema.parse(request.body);
    const withdrawal = await createWithdrawal({
      userId: user.sub,
      walletType: parsed.walletType,
      withdrawalType: parsed.withdrawalType,
      bankAccountId: parsed.bankAccountId,
      amountInr: parsed.amountInr,
    });

    void reply.status(201).send({
      success: true,
      data: withdrawal,
    });
  } catch (error) {
    handleWithdrawalError(error, reply);
  }
}

export async function updateWithdrawalStatusController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const { id } = request.params as { id: string };
    const parsed = updateWithdrawalStatusSchema.parse(request.body);
    const withdrawal = await updateWithdrawalStatus({
      actorRole: user.role,
      withdrawalId: id,
      status: parsed.status,
      rejectionReason: parsed.rejectionReason,
    });

    void reply.status(200).send({
      success: true,
      data: withdrawal,
    });
  } catch (error) {
    handleWithdrawalError(error, reply);
  }
}

function handleWithdrawalError(error: unknown, reply: FastifyReply): void {
  if (error instanceof WithdrawalError) {
    void reply.status(error.statusCode).send({
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    void reply.status(409).send({
      success: false,
      error: {
        code: 'BANK_ACCOUNT_EXISTS',
        message: 'This bank account is already saved.',
      },
    });
    return;
  }

  throw error;
}
