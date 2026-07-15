# Archive — marketplace-v1 cleanup

This branch (`chore/ui-driven-cleanup`) strips the repository down to the two
pages that are actually live: the prelaunch landing page (with the insider
signup form) and its `/confirmed` destination, plus the `/insider/[code]`
referral redirect and `/privacy` page that support the same funnel. Everything
else — the full marketplace surface (auth, bookings, messages, reviews,
artists, agencies, admin, users, notifications, payments) — is removed.

Nothing here is lost. The complete pre-cleanup state is tagged:

```
git checkout archive/marketplace-v1
```

That tag is the commit immediately before the first cleanup deletion. Use it
to recover any removed module, model, or test wholesale.

## Worth lifting verbatim later

If/when auth or payments come back, these pieces of the removed code were
judged good enough to reuse rather than rewrite from scratch:

- **Timing-safe login + decoy-hash comparison** — `apps/api/src/auth/auth.service.ts`
  (search `timingSafeEqual`, decoy password hash path around the login
  method). Prevents timing attacks from distinguishing "user not found" from
  "wrong password."
- **HMAC-signed OAuth state handling** — `apps/api/src/auth/auth.service.ts`
  (`createHmac('sha256', ...)` around the Google OAuth start/callback flow).
  Signs and verifies the OAuth `state` param so it can't be forged or replayed
  cross-session.
- **Double-submit CSRF setup** — the cookie/header pair mechanism in
  `apps/api/src/main.ts` and the cookie-minting endpoint that lived in
  `apps/api/src/auth/auth.controller.ts`. Note: the surviving version on this
  branch is a corrected copy (see "CSRF findings" below), not a straight
  archive-and-forget — the original had a real gap.
- **Websocket room derivation** — `apps/api/src/messages/messages.gateway.ts`
  (`getUserRoom` / `getConversationRoom`). Clean per-user and per-conversation
  Socket.IO room naming that's easy to reuse for any future realtime feature.
- **Characterization test suites from the remediation run** — the
  bookings/messages/reviews characterization specs added in the prior
  `chore/audit-remediation` work (commit `31ca22e` and its ancestors,
  reachable from this tag). These describe current marketplace behavior in
  detail and are a good starting point if those features are rebuilt.

## CSRF findings (Phase 1 verification)

Two issues surfaced while confirming the CSRF mechanism is standalone from
auth, both fixed on this branch rather than archived as-is:

1. `GET /auth/csrf` (the endpoint `apps/web/src/lib/api.ts` calls to bootstrap
   the CSRF cookie) was a method on `AuthController`, which is otherwise
   entirely login/OAuth/MFA code. It had no session/DB dependency — it only
   generates a random token and sets a cookie from env config — so it has
   been extracted into a standalone controller with the same route path.
2. The double-submit check in `main.ts` only ran when an auth cookie was
   present (`if (!cookies[authCookieName]) { next(); return; }`). Since the
   prelaunch signup flow never establishes an auth cookie, CSRF enforcement
   was effectively a no-op for the one public write endpoint in production,
   even though the client always attaches a token. The gate has been changed
   to check every unsafe-method request unconditionally.

## Keep-list

| Survivor | Justification |
|---|---|
| `PrelaunchModule` (controller/service, insiders + stats endpoints only) | Backs the only live write path (`POST /prelaunch/insiders`) and the founding-count read (`GET /prelaunch/stats`) used by the landing page. |
| `PrelaunchLead` Prisma model | Backing table for insider signups; holds production data. Untouched. |
| `MailerModule`, pruned to `sendInsiderWelcome` + `escapeHtml` + core `sendEmail` | `createInsider` sends a welcome email on signup; every other mailer method's only callers (auth, admin, bookings) are deleted. |
| `RateLimitModule` (Upstash-backed, memory fallback) | Already guards `createInsider`/`createLead` at 5 req/60s per IP; standalone, no auth dependency. |
| CSRF cookie-mint endpoint + double-submit middleware | Protects the signup form's only mutation; extracted from auth into a standalone controller (see findings above). |
| CORS allowlist, structured request logging, security headers, `GlobalExceptionFilter` | Generic `main.ts` middleware with no dependency on any deleted module. |
| `PrismaModule` | Required by every surviving service. |
| Env: `DATABASE_URL`, `WEB_ORIGIN`, `RESEND_API_KEY`, `EMAIL_FROM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CSRF_COOKIE_*`, `TRUST_PROXY`, `PORT`, `NODE_ENV` | Consumed by a surviving module (mailer, rate limiter, CORS/cookie config, Prisma). |

## Removed (not usage-verified against the live pages)

`POST /prelaunch/leads` (legacy waitlist form, superseded by the insider
programme) and `GET /prelaunch/referrals/:code` (unused lookup — the
`/insider/[code]` page never calls it; it only writes the code to
`localStorage` client-side) had no live caller anywhere in `apps/web`. Removed
along with `scripts/smoke-prelaunch.mjs`, which only exercised the legacy
`/prelaunch/leads` endpoint and a `/signup` route that no longer exists.

Full deletion inventory (modules, Prisma models, dependencies, env vars) is in
the final cleanup report delivered at the end of this run.
