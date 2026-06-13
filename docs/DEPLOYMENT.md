# Deployment Guide

This project is currently set up for local development with SQLite. Production deployment needs a few environment and database decisions.

## Local Build Check

```bash
npm install
npm run db:push
npm run db:generate
npm run build
```

## Frontend Deployment

Frontend app:

```text
apps/web
```

Recommended platforms:

- Vercel
- Netlify
- Any Node host that supports Next.js

Required environment variable:

```text
NEXT_PUBLIC_API_URL=https://your-api-domain.com
```

## Backend Deployment

Backend app:

```text
apps/api
```

Recommended platforms:

- Render
- Railway
- Fly.io
- VPS with Node.js 20+

Required production tasks:

1. Use a production database. SQLite is fine locally, but a hosted database is better for production.
2. Set secure JWT, HMAC, and encryption secrets.
3. Set CORS to the production frontend URL.
4. Run Prisma migration or schema sync.
5. Generate Prisma client.
6. Start the compiled server.

## Environment Checklist

Set these values for production based on `apps/api/src/shared/config/env.ts` and `.env.example`:

- `DATABASE_URL`
- `PORT`
- `NODE_ENV=production`
- `CORS_ORIGIN`
- `JWT_PRIVATE_KEY`
- `JWT_PUBLIC_KEY`
- `HMAC_SECRET`
- `ENCRYPTION_KEY`
- Email provider values if email sending is enabled.

## Production Commands

Backend:

```bash
npm run build:api
npm run db:generate
npm run start --workspace=apps/api
```

Frontend:

```bash
npm run build:web
npm run start --workspace=apps/web
```

## Admin Setup

Use the existing admin script or update the database to make a user role `ADMIN`.

Default development admin used in this project:

```text
admin@navipay.local
NaviAdmin@2026!
```

Change this before production.

## Upload Notes

Admin QR and home banner images are stored as data URLs in `AppSetting`.

For production scale, consider moving uploads to object storage such as S3, Cloudinary, or UploadThing and storing only URLs in the database.
