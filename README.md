# NaviPay Clone

NaviPay Clone is a full-stack wallet and exchange-style web app. It has a Next.js frontend, a Fastify backend API, Prisma with SQLite for local data, user authentication, deposits, withdrawals, admin controls, banner settings, support-link settings, and wallet management.

## Where Things Are

- Frontend: `apps/web`
- Backend: `apps/api`
- Shared TypeScript package: `packages/types`
- Database schema: `apps/api/prisma/schema.prisma`
- Local SQLite database: `apps/api/prisma/dev.db`
- Main docs: `docs`

## Main Features

- User login/register/profile.
- INR, USDT, and NaviToken wallet display.
- Deposit flow with admin-controlled payment QR.
- Withdrawal flow with bank and UPI payout details.
- Admin dashboard with users, deposits, withdrawals, transactions, QR, banner, and support settings.
- Admin-uploaded home banner.
- Admin-controlled Help Center redirect link.

## Run Locally

```bash
npm install
npm run db:push
npm run db:generate
npm run dev
```

Then open:

- Web app: `http://localhost:3000`
- API health check: `http://localhost:4000/api/health`

## Useful Commands

```bash
npm run dev          # Run API and web together
npm run dev:api      # Run backend only
npm run dev:web      # Run frontend only
npm run db:push      # Sync Prisma schema to SQLite
npm run db:generate  # Generate Prisma client
npm run build        # Build all workspaces
npm run lint         # Type/lint checks
```

## Documentation

- `docs/FRONTEND.md`: Frontend routes, components, styling, and API client.
- `docs/BACKEND.md`: Backend modules, database, routes, and settings.
- `docs/FOLDER_STRUCTURE.md`: What each important folder stores.
- `docs/FILE_REFERENCE.md`: What each important source file does.
- `docs/DEPLOYMENT.md`: Deployment notes and production checklist.
