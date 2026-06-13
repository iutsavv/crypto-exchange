# NaviPay Web App

This folder contains the Next.js frontend for NaviPay.

## Purpose

The web app renders all user and admin screens:

- Login and register pages.
- User dashboard home page.
- Deposit page.
- Withdrawal page with bank and UPI payout account forms.
- Profile page.
- Admin panel.

## Run Only The Web App

From the repository root:

```bash
npm run dev:web
```

The app runs at `http://localhost:3000`.

The frontend expects the backend API at `http://localhost:4000` unless `NEXT_PUBLIC_API_URL` is set.

## Important Files

- `app/layout.tsx`: Root app layout and metadata.
- `app/globals.css`: Main styling for all pages.
- `app/page.tsx`: Redirects the base route to login.
- `app/(auth)/login/page.tsx`: Login/register screen shell.
- `app/(dashboard)/layout.tsx`: Dashboard shell wrapper.
- `components/dashboard/DashboardShell.tsx`: User navigation shell and admin redirect guard.
- `components/dashboard/AdminPanel.tsx`: Full admin panel UI and admin settings.
- `components/dashboard/WithdrawForm.tsx`: User withdrawal UI with bank and UPI payout support.
- `components/dashboard/ProfileContent.tsx`: Profile page and Help Center link.
- `lib/api-client.ts`: Fetch wrapper and typed API methods.

More file details are in `../../docs/FILE_REFERENCE.md`.
