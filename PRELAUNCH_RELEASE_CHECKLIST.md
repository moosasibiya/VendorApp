# Vendr Studios Pre-Launch Release Checklist

## Required Envs

- Web: `NEXT_PUBLIC_API_BASE_URL` (required in production, baked in at build time), `NEXT_PUBLIC_WEB_URL`, `NEXT_PUBLIC_LAUNCH_DATE` (optional — countdown shows a "coming soon" state when unset).
- API: `DATABASE_URL`, `DIRECT_URL`, `WEB_ORIGIN` (required in production — used for CORS and invite links), `RESEND_API_KEY`, `EMAIL_FROM` (both required in production), `CSRF_COOKIE_NAME`, `CSRF_COOKIE_SAME_SITE`, `CSRF_COOKIE_SECURE`, `CSRF_COOKIE_DOMAIN`, `TRUST_PROXY`, `PORT`, `NODE_ENV`.
- Rate limiting: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (both required in production — the server now fails fast at startup if either is missing), `RATE_LIMIT_KEY_PREFIX` (optional).

There is currently no auth module in the API (it was archived — see `docs/ARCHIVE.md`), so there are no `JWT_*`, `SESSION_SECRET`, `RESET_TOKEN_PEPPER`, `BACKUP_CODE_PEPPER`, or `AUTH_COOKIE_*` variables to set. If auth is reintroduced, add its envs back here at that point.

## Database Migrations

Run migrations against the hosted production database, not localhost:

```bash
pnpm --filter @vendorapp/api run migrate:deploy
pnpm --filter @vendorapp/api run migrate:status
```

**Before running this against production**, note that the migration history now includes `20260715120000_drop_marketplace_and_auth_tables`, which is destructive — it drops the entire pre-cleanup marketplace/auth schema (users, artists, bookings, reviews, messages, and more; `prelaunch_leads` is untouched). This is not an additive change like earlier migrations in this list used to be. Do not run `migrate:deploy` against a database that still has live marketplace data until that migration has been reviewed and signed off, a verified backup of the affected tables exists, and a rollback plan is in place.

## Waitlist Capture Verification

1. Run `pnpm --filter @vendorapp/api run prisma:generate`.
2. Run `pnpm --filter @vendorapp/api run migrate:deploy` against the hosted DB.
3. Open `/` and submit the insider signup form with a new email.
4. Confirm the form redirects to `/confirmed` with the referral code and invite link present.
5. Submit the same email again from `/` and confirm it still returns success (`duplicate: true` in the API response) rather than an error.
6. Confirm the `prelaunch_leads` row stores `email`, `firstName`, `lastName`, `phoneNumber`, `userType`, `referralCode`, `interestType`, `source=INSIDER_PROGRAMME`, and timestamps.

## Deployment Steps

1. Install dependencies from a clean checkout: `pnpm install`.
2. Generate Prisma client and deploy migrations for the hosted API database (see the destructive-migration warning above).
3. Build the API: `pnpm --filter @vendorapp/api build`.
4. Build the web app: `pnpm --filter @vendorapp/web build`.
5. Deploy API first.
6. Deploy web second with `NEXT_PUBLIC_API_BASE_URL` pointing at the deployed API.
7. Smoke test `/api/health`, `/`, `/insider/[an existing referral code]`, `/privacy`, and waitlist capture.

## Smoke Tests

- Pre-launch page loads even if the API is cold/down.
- The insider signup form on `/` accepts a new signup and redirects to `/confirmed` with a referral code and invite link.
- Submitting a referral code from `/insider/[code]` pre-fills correctly and credits the referrer on a successful signup.
- Duplicate waitlist submission returns success and does not crash.
- Mobile viewport: hero, CTA buttons, waitlist form, and footer do not overflow.
- Keyboard: tab order reaches nav links, CTA buttons, form controls, and the submit button.

There is currently no automated smoke-test script (`scripts/smoke-prelaunch.mjs` and its `pnpm smoke:prelaunch` entry point were removed along with the legacy `/prelaunch/leads` endpoint they exercised — see `docs/ARCHIVE.md`). The list above is manual until a replacement script is written against the current `/prelaunch/insiders` and `/prelaunch/stats` endpoints.

## Rollback Notes

- Web rollback is safe on its own as long as the API it points to is unchanged.
- **API rollback is only safe with respect to the marketplace/auth schema if the destructive migration above has not yet been applied.** Once `20260715120000_drop_marketplace_and_auth_tables` has run against a database, rolling back the API code does not restore the dropped tables — only a restore from the backup taken before that migration can do that. See the migration review for the specific backup and rollback commands.
- If waitlist capture fails in production, there is currently no alternate capture route to fall back to (the legacy `/prelaunch/leads` path and its `/signup` page no longer exist) — recovery means rolling back to the previous working deploy.

## Month-One Platform Work

- Server-side app route authorization and loading states.
- Admin workflow for artist pool review, waitlist waves, and launch-slot management.
- End-to-end tests for signup, onboarding, discovery, booking, messaging, payments, and support.
- Media upload/storage hardening and production observability.

(This section describes future work that doesn't exist yet, consistent with the current prelaunch-only scope of the API.)
