import type { FastifyReply, FastifyRequest } from 'fastify';
import {
  confirmDepositSchema,
  createDepositSchema,
  submitTxHashSchema,
} from './deposit.types.js';
import {
  confirmDeposit,
  createDepositOrder,
  DepositError,
  getDeposit,
  getDepositConfig,
  getWallet,
  listDeposits,
  submitDepositTxHash,
} from './deposit.service.js';

function requireUser(request: FastifyRequest) {
  if (!request.user?.sub) {
    throw new DepositError('Authentication required', 401, 'UNAUTHORIZED');
  }

  return request.user;
}

export async function depositConfigController(
  _request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  void reply.status(200).send({
    success: true,
    data: await getDepositConfig(),
  });
}

export async function walletController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const wallet = await getWallet(user.sub);

    void reply.status(200).send({
      success: true,
      data: wallet,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

export async function createDepositController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const parsed = createDepositSchema.parse(request.body);
    const deposit = await createDepositOrder({
      userId: user.sub,
      amountUsdt: parsed.amountUsdt,
      plan: parsed.plan,
      network: parsed.network,
    });

    void reply.status(201).send({
      success: true,
      data: deposit,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

export async function listDepositsController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const deposits = await listDeposits(user.sub);

    void reply.status(200).send({
      success: true,
      data: deposits,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

export async function getDepositController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const { id } = request.params as { id: string };
    const deposit = await getDeposit(user.sub, id);

    void reply.status(200).send({
      success: true,
      data: deposit,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

export async function submitDepositTxHashController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const { id } = request.params as { id: string };
    const parsed = submitTxHashSchema.parse(request.body);
    const deposit = await submitDepositTxHash({
      userId: user.sub,
      depositId: id,
      txHash: parsed.txHash,
    });

    void reply.status(200).send({
      success: true,
      data: deposit,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

export async function confirmDepositController(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    const user = requireUser(request);
    const { id } = request.params as { id: string };
    const parsed = confirmDepositSchema.parse(request.body ?? {});
    const deposit = await confirmDeposit({
      actorRole: user.role,
      depositId: id,
      txHash: parsed.txHash,
    });

    void reply.status(200).send({
      success: true,
      data: deposit,
    });
  } catch (error) {
    handleDepositError(error, reply);
  }
}

function handleDepositError(error: unknown, reply: FastifyReply): void {
  if (error instanceof DepositError) {
    void reply.status(error.statusCode).send({
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  throw error;
}
