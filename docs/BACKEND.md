# Backend Guide

The backend is in `apps/api` and uses Fastify, Prisma, SQLite, and JWT sessions.

## Server Startup

- `src/server.ts` starts the server.
- `src/app.ts` builds the Fastify app, registers CORS, cookies, security middleware, rate limits, routes, and request logging.

The body limit is configured in `src/app.ts` so admin image uploads can pass through:

```ts
bodyLimit: 6 * 1024 * 1024
```

## Modules

### Auth

Folder: `src/modules/auth`

Handles registration, login, refresh tokens, logout, current user, profile updates, auth middleware, CSRF checks, and admin role data.

### Admin

Folder: `src/modules/admin`

Handles:

- Overview stats.
- User search and role/verification/suspension changes.
- Wallet edits and manual adjustments.
- Deposit request review.
- Withdrawal request processing.
- Transaction feed.
- Site settings.

Admin settings currently include:

- `depositQrDataUrl`
- `homeBannerDataUrl`
- `supportUrl`
- `supportLabel`

### Deposits

Folder: `src/modules/deposits`

Handles deposit config, deposit creation, user deposit list, TxID submission, and deposit confirmation.

The public config endpoint also returns the admin-controlled QR/banner/support settings used by the frontend.

### Withdrawals

Folder: `src/modules/withdrawals`

Handles bank/UPI payout accounts, withdrawal requests, wallet deduction, rejection refund, and status changes.

## Database

Prisma schema:

```text
apps/api/prisma/schema.prisma
```

Important models:

- `User`
- `Wallet`
- `Deposit`
- `BankAccount`
- `Withdrawal`
- `Session`
- `AuditLog`
- `EmailVerificationToken`
- `AppSetting`

`BankAccount` stores both bank and UPI payout methods through `payoutType`.

## Known Typecheck Note

Full API lint/typecheck currently has pre-existing type issues in shared middleware/JWT files:

- `src/shared/middleware/helmet.ts`
- `src/shared/middleware/rateLimiter.ts`
- `src/shared/utils/jwt.ts`

Feature-specific runtime checks for admin/banner/support/UPI flows pass.
