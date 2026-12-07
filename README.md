# Darus Sunnah MMS

Next.js application with server-side authentication and Neon PostgreSQL persistence.

## Local setup

1. Create a Neon PostgreSQL project yourself and copy its pooled connection string. Do not commit it.
2. Copy `.env.example` to `.env.local` and fill `DATABASE_URL`, `BETTER_AUTH_SECRET` (32+ random characters), `BETTER_AUTH_URL`, `SMSGAT_API_KEY`, and `INITIAL_ADMIN_SETUP_KEY` (32+ random characters). Keep all values server-only.
3. Configure a SMSGAT account and confirm SMS credits/sender configuration. SMS delivery is required for first-admin setup, guardian signup, and password reset.
4. Install dependencies with `npm install`.
5. Apply database migrations with `npm run db:migrate`.
6. Start locally with `npm run dev`.
7. Bootstrap the first super-admin by POSTing to `/api/setup-admin` with header `x-initial-admin-key: <INITIAL_ADMIN_SETUP_KEY>` and JSON `{ "phoneNumber": "01..." }`. Submit the same request with `code`, `name`, and a strong `password` after receiving the OTP. This endpoint is one-time; remove `INITIAL_ADMIN_SETUP_KEY` from local/hosting environment variables immediately after success.
8. Sign in as the super-admin. Create institutional records, then approve guardian registrations and link each account to its guardian/student profile.

Never put real student, health, identity, or financial data into a public demo deployment. The database content is real and persistent; this app does not yet provide a complete teacher account provisioning workflow, so teacher login is not ready for operations. Guardian access requires an admin-created guardian/student link. Review access rules and backups before institutional use.

## Deployment

Vercel is the simplest compatible host for this Next.js app. Create/choose the Vercel project and Neon/SMSGAT accounts yourself, connect the repository, set the required server environment variables for Production and Preview separately, and deploy only after the initial admin setup key has been reviewed. `BETTER_AUTH_URL` must match the deployed origin and `BETTER_AUTH_SECRET` must be a unique strong secret. Run migrations against the intended Neon database before serving traffic. Do not use Preview deployments with production student data.

Android installation: publish over HTTPS, open the site in Chrome, then use the browser menu's Install app/Add to Home screen option. iPhone/iPad: open in Safari, Share, then Add to Home Screen. Installability depends on the shipped web manifest/icons and HTTPS; these steps install the web app and do not create native store apps.

## Checks

- `npm run lint`
- `npx tsc --noEmit --incremental false`
- `npm run build`
