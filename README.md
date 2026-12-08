# Darus Sunnah MMS

Next.js application with server-side authentication and Neon PostgreSQL persistence.

## Local setup

1. Create a Neon PostgreSQL project yourself and copy its pooled connection string. Do not commit it.
2. Copy `.env.example` to `.env.local` and fill `DATABASE_URL`, `BETTER_AUTH_SECRET` (32+ random characters), `BETTER_AUTH_URL`, and `INITIAL_ADMIN_SETUP_KEY` (32+ random characters). Keep all values server-only.
3. Login and registration use mobile number plus password and do not require SMS or OTP. The optional SMS gateway settings are only used by SMS-based password recovery; leave them unset for now if you have not chosen a provider.
4. Install dependencies with `npm install`.
5. Apply database migrations with `npm run db:migrate`.
6. Start locally with `npm run dev`.
7. Visit `/setup-admin`, enter the first Admin's name, mobile, password, and `INITIAL_ADMIN_SETUP_KEY`. This setup is one-time; remove the key from local/hosting environment variables immediately after success.
8. Teachers and guardians can submit an account request with mobile/password. They stay pending until the Admin verifies their identity, links the correct institutional profile, and approves them. Guardians must be linked to the correct children. Teachers need classes and branches assigned before operational use.

Never put real student, health, identity, or financial data into a public demo deployment. The database content is real and persistent; this app does not yet provide a complete teacher account provisioning workflow, so teacher login is not ready for operations. Guardian access requires an admin-created guardian/student link. Review access rules and backups before institutional use.

## Deployment

Vercel is the simplest compatible host for this Next.js app. Connect the repository and set `DATABASE_URL`, a unique `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` matching the deployed origin, and a one-time `INITIAL_ADMIN_SETUP_KEY` for Production. SMS provider variables are not needed for registration/sign-in. Run migrations against the intended Neon database before serving traffic. Do not use Preview deployments with production student data.

Android installation: publish over HTTPS, open the site in Chrome, then use the browser menu's Install app/Add to Home screen option. iPhone/iPad: open in Safari, Share, then Add to Home Screen. Installability depends on the shipped web manifest/icons and HTTPS; these steps install the web app and do not create native store apps.

## Checks

- `npm run lint`
- `npx tsc --noEmit --incremental false`
- `npm run build`
