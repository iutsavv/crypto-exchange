import type { FastifyInstance } from 'fastify';
import { authenticateToken, csrfProtection } from '../auth/auth.middleware.js';
import {
  adminAdjustWalletController,
  adminAuditLogsController,
  adminConfirmDepositController,
  adminDepositsController,
  adminOverviewController,
  adminSettingsController,
  adminTransactionsController,
  adminUpdateDepositQrController,
  adminUpdateHomeBannerController,
  adminUpdateSupportLinkController,
  adminUpdateUserController,
  adminUpdateWalletController,
  adminUpdateWithdrawalController,
  adminUsersController,
  adminWithdrawalsController,
} from './admin.controller.js';

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.get('/overview', { preHandler: [authenticateToken] }, adminOverviewController);
  app.get('/users', { preHandler: [authenticateToken] }, adminUsersController);
  app.patch(
    '/users/:id',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateUserController
  );
  app.patch(
    '/users/:id/wallet',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateWalletController
  );
  app.post(
    '/users/:id/wallet-adjustment',
    { preHandler: [authenticateToken, csrfProtection] },
    adminAdjustWalletController
  );

  app.get('/deposits', { preHandler: [authenticateToken] }, adminDepositsController);
  app.post(
    '/deposits/:id/confirm',
    { preHandler: [authenticateToken, csrfProtection] },
    adminConfirmDepositController
  );

  app.get('/withdrawals', { preHandler: [authenticateToken] }, adminWithdrawalsController);
  app.post(
    '/withdrawals/:id/status',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateWithdrawalController
  );

  app.get('/audit-logs', { preHandler: [authenticateToken] }, adminAuditLogsController);
  app.get('/transactions', { preHandler: [authenticateToken] }, adminTransactionsController);
  app.get('/settings', { preHandler: [authenticateToken] }, adminSettingsController);
  app.post(
    '/settings/deposit-qr',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateDepositQrController
  );
  app.post(
    '/settings/home-banner',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateHomeBannerController
  );
  app.post(
    '/settings/support-link',
    { preHandler: [authenticateToken, csrfProtection] },
    adminUpdateSupportLinkController
  );
}
