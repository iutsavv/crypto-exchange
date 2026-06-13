import type { FastifyInstance } from 'fastify';
import { authenticateToken, csrfProtection } from '../auth/auth.middleware.js';
import {
  confirmDepositController,
  createDepositController,
  depositConfigController,
  getDepositController,
  listDepositsController,
  submitDepositTxHashController,
  walletController,
} from './deposit.controller.js';

export async function depositRoutes(app: FastifyInstance): Promise<void> {
  app.get('/config', depositConfigController);

  app.get('/wallet', { preHandler: [authenticateToken] }, walletController);
  app.get('/deposits', { preHandler: [authenticateToken] }, listDepositsController);
  app.get('/deposits/:id', { preHandler: [authenticateToken] }, getDepositController);

  app.post(
    '/deposits',
    { preHandler: [authenticateToken, csrfProtection] },
    createDepositController
  );
  app.post(
    '/deposits/:id/tx-hash',
    { preHandler: [authenticateToken, csrfProtection] },
    submitDepositTxHashController
  );
  app.post(
    '/deposits/:id/confirm',
    { preHandler: [authenticateToken, csrfProtection] },
    confirmDepositController
  );
}
