# File Reference

This document explains the important source files in the project.

## Root Files

- `package.json`: Root workspace scripts for dev, build, db, and lint.
- `.env.example`: Example environment settings.
- `tsconfig.base.json`: Shared TypeScript compiler options.

## Backend Files

- `apps/api/src/server.ts`: Starts Fastify on the configured port.
- `apps/api/src/app.ts`: Creates the Fastify app, configures body size, CORS, cookies, middleware, routes, and logging.
- `apps/api/src/shared/config/env.ts`: Validates and exposes environment variables.
- `apps/api/src/shared/db/prisma.ts`: Creates the Prisma client.
- `apps/api/src/shared/middleware/errorHandler.ts`: Converts backend errors into API responses.
- `apps/api/src/shared/middleware/helmet.ts`: Registers security headers.
- `apps/api/src/shared/middleware/rateLimiter.ts`: Registers API rate limiting.
- `apps/api/src/shared/utils/crypto.ts`: Encryption and hashing helpers.
- `apps/api/src/shared/utils/email.ts`: Email sending helpers.
- `apps/api/src/shared/utils/hibp.ts`: Password breach checking helper.
- `apps/api/src/shared/utils/jwt.ts`: JWT signing and verification helpers.
- `apps/api/src/shared/utils/logger.ts`: Pino logger setup.

## Backend Auth Module

- `auth.controller.ts`: HTTP handlers for auth routes.
- `auth.middleware.ts`: Auth token and CSRF middleware.
- `auth.routes.ts`: Fastify auth route registration.
- `auth.service.ts`: Register, login, refresh, logout, current user, and profile logic.
- `auth.types.ts`: Zod schemas and auth types.

## Backend Admin Module

- `admin.controller.ts`: Admin HTTP handlers.
- `admin.routes.ts`: Admin route registration under `/api/admin`.
- `admin.service.ts`: Admin business logic for users, wallets, deposits, withdrawals, transactions, banner, QR, and support settings.
- `admin.types.ts`: Admin request validation schemas.

## Backend Deposits Module

- `deposit.controller.ts`: Deposit HTTP handlers.
- `deposit.routes.ts`: Deposit route registration.
- `deposit.service.ts`: Deposit config, orders, TxID, confirmation, and public app settings.
- `deposit.types.ts`: Deposit plans, networks, and validation schemas.

## Backend Withdrawals Module

- `withdrawal.controller.ts`: Withdrawal and payout account HTTP handlers.
- `withdrawal.routes.ts`: Withdrawal route registration.
- `withdrawal.service.ts`: Bank/UPI payout accounts, withdrawal creation, wallet deduction, and status update logic.
- `withdrawal.types.ts`: Withdrawal rates and validation schemas.

## Frontend App Files

- `apps/web/app/layout.tsx`: Root HTML and metadata.
- `apps/web/app/globals.css`: All page and component styles.
- `apps/web/app/page.tsx`: Redirects root route to login.
- `apps/web/app/(auth)/layout.tsx`: Auth layout.
- `apps/web/app/(auth)/login/page.tsx`: Login/register page shell.
- `apps/web/app/(auth)/register/page.tsx`: Redirects register route.
- `apps/web/app/(dashboard)/layout.tsx`: Dashboard layout wrapper.
- `apps/web/app/(dashboard)/home/page.tsx`: User home dashboard and bottom banner area.
- `apps/web/app/(dashboard)/deposit/page.tsx`: Deposit page.
- `apps/web/app/(dashboard)/withdraw/page.tsx`: Withdrawal page.
- `apps/web/app/(dashboard)/profile/page.tsx`: Profile page.
- `apps/web/app/(dashboard)/admin/page.tsx`: Admin page.

## Frontend Components

- `LoginForm.tsx`: Login form and admin/user redirect.
- `RegisterForm.tsx`: User registration flow.
- `PasswordStrengthMeter.tsx`: Password strength UI.
- `DashboardShell.tsx`: User shell, bottom nav, admin redirect guard.
- `AdminPanel.tsx`: Admin dashboard, users, requests, transactions, QR, banner, support settings, logout.
- `DepositForm.tsx`: Deposit creation, QR display, and TxID submission.
- `WithdrawForm.tsx`: Withdrawal creation with bank and UPI payout accounts.
- `ProfileContent.tsx`: Profile page, balances, payout summary, activity, Help Center redirect.
- `PlaceholderPage.tsx`: Reusable placeholder component.

## Frontend Lib Files

- `api-client.ts`: API methods, token storage, refresh retry, and safer error parsing.
- `validations/login.schema.ts`: Login form validation.
- `validations/register.schema.ts`: Register form validation.

## Shared Package Files

- `packages/types/src/auth.ts`: Shared auth types.
- `packages/types/src/index.ts`: Shared package exports.
