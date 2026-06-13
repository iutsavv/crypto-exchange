# NaviPay API

This folder contains the Fastify backend for NaviPay.

## Purpose

The API handles:

- Auth, sessions, refresh tokens, and admin role checks.
- Wallet balances.
- Deposits and payment QR settings.
- Withdrawals with bank and UPI payout details.
- Admin user, wallet, deposit, withdrawal, transaction, banner, and support-link controls.
- Prisma database access.

## Run Only The API

From the repository root:

```bash
npm run dev:api
```

The API runs at `http://localhost:4000`.

## Database

Local development uses SQLite through Prisma.

```bash
npm run db:push
npm run db:generate
```

Schema file:

```text
apps/api/prisma/schema.prisma
```

## Important Files

- `src/server.ts`: Starts the API server.
- `src/app.ts`: Creates Fastify, registers middleware and routes, and sets upload body limit.
- `src/modules/auth/*`: Authentication and sessions.
- `src/modules/admin/*`: Admin dashboard APIs and settings.
- `src/modules/deposits/*`: Deposit plans, deposit orders, QR/banner/support public config.
- `src/modules/withdrawals/*`: Withdrawal and payout account APIs.
- `src/shared/db/prisma.ts`: Prisma client singleton.
- `src/shared/config/env.ts`: Environment variable validation and defaults.

More file details are in `../../docs/FILE_REFERENCE.md`.
