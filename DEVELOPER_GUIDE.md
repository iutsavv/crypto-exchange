# Developer Guide: Secure Crypto Exchange Platform (NaviPay)

Welcome to the Secure Crypto Exchange Platform project. This document provides an overview of the architecture, the technology stack, current progress, and essential guidelines for developers contributing to the codebase.

## 1. Project Overview

We are building a **production-grade, secure cryptocurrency exchange platform**. The application is designed to be highly secure, following financial industry best practices. It features a modern, clean light theme (inspired by NaviPay) and a robust backend designed to prevent common vulnerabilities (e.g., timing attacks, XSS, CSRF, plaintext data exposure).

## 2. Technology Stack

The project is structured as a **Monorepo** using npm workspaces.

### Frontend (`apps/web`)
*   **Framework**: Next.js 14 (App Router)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS v4 (Light theme with specific brand colors)
*   **Forms & Validation**: React Hook Form + Zod
*   **Icons**: Inline SVG icons for zero-dependency fast loading

### Backend (`apps/api`)
*   **Framework**: Fastify (high performance, low overhead)
*   **Language**: TypeScript (run via `tsx`)
*   **Database ORM**: Prisma
*   **Database**: SQLite (currently for development), mapped for PostgreSQL (production)
*   **Validation**: Zod
*   **Logging**: Pino (structured JSON logging)

### Shared Packages (`packages/types`)
*   Contains shared TypeScript interfaces, request/response payloads, and constants (e.g., `AuditAction`) used by both the frontend and backend.

---

## 3. Current Implementation Status

### Completed Features
*   **Monorepo Setup**: Configured npm workspaces, TypeScript configurations, and ESLint.
*   **Database Schema**: Designed `User`, `Session`, `EmailVerificationToken`, and `AuditLog` tables.
*   **Core Backend Security Utilities**:
    *   `argon2id` for password hashing.
    *   `AES-256` for encrypting PII (e.g., phone numbers).
    *   `RS256` asymmetric keys for short-lived JWT Access Tokens.
    *   Opaque SHA-256 hashed Refresh Tokens.
    *   Constant-time operations to prevent timing attacks.
*   **Authentication API (`/api/auth`)**:
    *   `POST /register`: Registers user, encrypts data, generates email verification token.
    *   `POST /login`: Validates credentials, checks HIBP for compromised passwords, issues tokens.
    *   `POST /refresh`: Implements strict token rotation.
    *   `POST /logout`: Invalidates sessions.
*   **Frontend Authentication UI**:
    *   Clean, light-themed authentication page (`/login`).
    *   Integrated `LoginForm` and `RegisterForm` with full client-side Zod validation.
    *   Real-time password strength meter.

---

## 4. Folder Structure

```text
crypto-exchange/
├── apps/
│   ├── api/                      # Fastify Backend
│   │   ├── prisma/
│   │   │   └── schema.prisma     # Database models
│   │   ├── src/
│   │   │   ├── modules/          # Domain-driven feature modules (e.g., auth)
│   │   │   │   └── auth/         # Auth controllers, services, schemas
│   │   │   ├── shared/           # Cross-module utilities (crypto, db, email, jwt)
│   │   │   ├── app.ts            # Fastify app instance & plugins
│   │   │   └── server.ts         # Server entry point
│   │   └── .env                  # Backend environment variables
│   │
│   └── web/                      # Next.js Frontend
│       ├── app/
│       │   ├── (auth)/           # Authentication routes group
│       │   ├── globals.css       # Global Tailwind CSS and Theme design system
│       │   ├── layout.tsx        # Root layout
│       │   └── page.tsx          # Root page (redirects to login)
│       ├── components/
│       │   └── auth/             # Reusable UI components (LoginForm, RegisterForm)
│       ├── lib/                  # Frontend utilities (api-client, validations)
│       └── .env.local            # Frontend environment variables
│
├── packages/
│   └── types/                    # Shared types & constants
│       └── src/
│           └── auth.ts           # Cross-package auth types
│
├── package.json                  # Monorepo root configuration
└── DEVELOPER_GUIDE.md            # This document
```

---

## 5. Local Development Setup

### Prerequisites
*   Node.js (v20+ recommended)
*   npm (v10+)

### Running the Project

1.  **Install Dependencies**:
    Run `npm install` from the **root** of the workspace. This will install dependencies for all apps and link the local `@crypto-exchange/types` package.

2.  **Environment Variables**:
    *   **Backend**: Edit `apps/api/.env`. Keys required include `AES_ENCRYPTION_KEY`, `HMAC_SECRET`, `RESEND_API_KEY`.
    *   **Frontend**: Edit `apps/web/.env.local`. Keys required include `NEXT_PUBLIC_API_URL` (points to `http://localhost:4000`).

3.  **Start the Backend (API)**:
    ```bash
    cd apps/api
    npx prisma db push      # Sync database schema
    npx prisma generate     # Generate Prisma client
    npm run dev             # Starts API on http://localhost:4000
    ```

4.  **Start the Frontend (Web)**:
    ```bash
    cd apps/web
    npx next dev --port 3000 # Starts Web UI on http://localhost:3000
    ```

---

## 6. Developer Guidelines & Rules

To maintain the integrity and security of the exchange platform, all developers **must** adhere to the following rules:

### Security First
1.  **Never store plaintext**: All PII (Phone Numbers, TOTP secrets) must be encrypted using `encryptAES256`. Passwords must be hashed with `hashPassword` (argon2id).
2.  **Audit Logs are mandatory**: Every sensitive action (login, trade, withdrawal, settings change) must be logged to the `AuditLog` table using the `writeAuditLog` utility in the backend. Provide the `userId`, `action` (from `AuditAction`), `ip`, and `userAgent`.
3.  **Prevent Timing Attacks**: When verifying records (like login attempts), always ensure the function takes a constant amount of time regardless of whether the user exists or not.
4.  **UUIDs Only**: Use `UUID` (v4) for all primary keys in the database. Never use auto-incrementing integers.

### API & Frontend Integration
*   **API Client**: Always use the `apiClient` located at `apps/web/lib/api-client.ts` to make requests to the backend. It automatically handles appending the `Authorization` header and automatically retries requests if the access token expires by hitting the `/refresh` endpoint.
*   **Shared Types**: If a payload structure or constant is shared between the API and the Web app, it must be placed in `packages/types/src/auth.ts`. (Note: Ensure constants are exported as `const` objects rather than `enum` to avoid ESM resolution issues with `tsx`).

### Styling
*   Do not use raw CSS files for component styling unless absolutely necessary. Rely on the Tailwind CSS utility classes.
*   Theming colors are defined in `apps/web/app/globals.css`. Always use CSS variables (e.g., `var(--brand-navy)`) or Tailwind classes instead of hardcoding hex codes.

---
*Happy coding! Always prioritize security and clean architecture.*
