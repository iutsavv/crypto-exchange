# Frontend Guide

The frontend is in `apps/web` and uses Next.js App Router.

## Routes

- `/login`: Login and register tabs.
- `/register`: Redirects to `/login`.
- `/home`: User home dashboard.
- `/deposit`: User deposit flow.
- `/withdraw`: User withdrawal flow.
- `/profile`: User profile, payout summary, activity, and Help Center.
- `/admin`: Admin panel. Admin users are redirected here after login.

## Admin Behavior

`DashboardShell.tsx` hides the normal user shell for `/admin`. It also redirects admins away from user pages and back to `/admin`.

## API Client

`lib/api-client.ts` stores the access token in memory, sends credentials for refresh cookies, retries requests after refresh, and now handles non-JSON error responses safely. This prevents upload errors from appearing as fake network errors.

## Styling

All app styling is currently in `app/globals.css`.

Important style groups:

- Auth screens.
- Dashboard shell and bottom nav.
- Home dashboard.
- Deposit page.
- Withdrawal page.
- Profile page.
- Admin panel.
- Admin banner / UPI additions.

## Banner Upload

Admin banner upload is handled in `AdminPanel.tsx`.

The selected image is resized in the browser before upload:

- Max width: `1600px`
- Max height: `700px`
- Output format: JPEG data URL
- Quality: `0.82`

This keeps uploads small enough for the API and database.

## Help Center Redirect

The Profile page fetches public config with `apiClient.getDepositConfig()` and reads:

- `supportUrl`
- `supportLabel`

Admin controls these values in Site Settings.
