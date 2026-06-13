import type { FastifyInstance } from 'fastify';
import { authenticateToken, csrfProtection } from '../auth/auth.middleware.js';
import {
  createBankAccountController,
  createWithdrawalController,
  listBankAccountsController,
  listWithdrawalsController,
  updateWithdrawalStatusController,
  withdrawalConfigController,
} from './withdrawal.controller.js';

export async function withdrawalRoutes(app: FastifyInstance): Promise<void> {
  app.get('/withdrawals/config', withdrawalConfigController);

  app.get('/bank-accounts', { preHandler: [authenticateToken] }, listBankAccountsController);
  app.post(
    '/bank-accounts',
    { preHandler: [authenticateToken, csrfProtection] },
    createBankAccountController
  );

  app.get('/withdrawals', { preHandler: [authenticateToken] }, listWithdrawalsController);
  app.post(
    '/withdrawals',
    { preHandler: [authenticateToken, csrfProtection] },
    createWithdrawalController
  );
  app.post(
    '/withdrawals/:id/status',
    { preHandler: [authenticateToken, csrfProtection] },
    updateWithdrawalStatusController
  );
}
