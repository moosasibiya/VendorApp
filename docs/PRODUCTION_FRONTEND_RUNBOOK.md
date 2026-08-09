# Vendr Frontend Production Runbook

Scope: `apps/web` only (the Next.js prelaunch site). This runbook does not cover
the API, database, or infrastructure — see the backend team's own runbook for
that. It reflects the state of the frontend after the `prod/frontend-hardening`
branch, produced against the `VENDR_FULL_PRODUCTION_DISCOVERY.md` audit.

## 1. What this app is today

A public prelaunch landing site and Insider/waitlist signup with referral
capture. Not a marketplace, not authenticated, no payments. See
`CLAUDE_FRONTEND_PRODUCTION_REPORT.md` for the full list of what changed.

## 2. Required environment variables

Set at build time — Next.js inlines `NEXT_PUBLIC_*` values into the client
bundle, so they must be present when `next build` runs, not just at runtime.
**Never put secrets in a `NEXT_PUBLIC_*` variable** — anything with that
prefix ships to every visitor's browser in plain text.

| Variable | Required? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | **Required in production** | Browser-facing API base URL (e.g. `https://api.vendr.studio/api`). Missing in production throws immediately on first client-side use (`src/lib/api.ts`). |
| `NEXT_PUBLIC_WEB_URL` | Recommended | Used for `metadataBase`, OpenGraph URLs, and `robots.ts`/`sitemap.ts`. Falls back to `https://vendr.studio` if unset. |
| `NEXT_PUBLIC_LAUNCH_DATE` | Optional | ISO 8601 launch date/time. Leave unset until a real date is confirmed — every consumer (ticker, footer, countdown) renders an explicit "coming soon" state instead of a stale or fabricated date when this is empty. Do not set a placeholder date "to make the countdown look nice." |
| `NEXT_PUBLIC_SIGNUP_ENABLED` | Optional, defaults to enabled | The launch gate added in this hardening pass (`src/lib/feature-flags.ts`). Set to the literal string `"false"` to take the signup form offline — see §4. |
| `NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED` | Optional, defaults to disabled | Renders an optional marketing-consent checkbox on signup. **Do not enable until the backend DTO on `POST /api/prelaunch/insiders` accepts a `marketingConsent` field** — enabling this before that silently discards the user's choice server-side. See §5. |

No other frontend env var is required for `next build`/`next start` to run.
`DEV_PREVIEW_MODE` is passed through by `next.config.ts` but has no active
consumer in source today.

## 3. Legal-content gate (`/privacy`)

`apps/web/src/content/legal/privacy-content.ts` is the single source of truth
for the privacy policy's approval state:

- `PRIVACY_CONTENT_STATUS: "DRAFT" | "APPROVED"` — currently `"DRAFT"`.
- `isPrivacyContentApproved()` returns `true` only when the status is
  `"APPROVED"` **and** every section body has been replaced (no
  `[PENDING APPROVED LEGAL COPY]` placeholders remain). This is a defensive
  check, not just a flag — there is no code path that lets leftover
  placeholder text render as an approved policy.
- The "Draft — not yet approved" banner on `/privacy` is driven by this
  function, not hardcoded.

**Before public production traffic**, legal/the Information Officer must:
1. Replace every placeholder section in `privacy-content.ts` with reviewed,
   POPIA-compliant copy.
2. Set `PRIVACY_EFFECTIVE_DATE`.
3. Flip `PRIVACY_CONTENT_STATUS` to `"APPROVED"`.

`NEXT_PUBLIC_SIGNUP_ENABLED` is **not** automatically linked to this status —
see §4 for why, and the operational decision this leaves open.

## 4. Signup launch gate

`isSignupEnabled()` in `src/lib/feature-flags.ts` reads
`NEXT_PUBLIC_SIGNUP_ENABLED`, defaulting to `true` (enabled) when unset.

- **Enabled (default):** normal signup flow — form, submit, generic success,
  redirect to `/confirmed`. This preserves today's behaviour; deploying this
  branch does not silently change what visitors can do.
- **Disabled (`NEXT_PUBLIC_SIGNUP_ENABLED=false`):** the `#join` section
  replaces the form with a static "Insider registrations reopening shortly"
  notice. No fields render, nothing is collected, no fake success is shown.

**Operational decision still open:** the audit's overall verdict was "not
ready for public collection of personal information" primarily because
`/privacy` is a placeholder. This hardening pass makes it *possible* to take
signup offline via one env var, but does **not** decide to flip it — that's a
founder/business call (it takes a live conversion path offline), not
something this branch should make unilaterally. Recommended sequencing:

1. If real production traffic is already hitting signup today, decide with
   the founder whether to set `NEXT_PUBLIC_SIGNUP_ENABLED=false` now, before
   any further public promotion, until §3 is resolved.
2. Once `isPrivacyContentApproved()` would return `true`, re-enable (or
   confirm it was never disabled).

## 5. Marketing-consent field (prepared, not active)

`isMarketingConsentFieldEnabled()` defaults to `false`. When `true`, VendrSignup
renders an optional checkbox and includes `marketingConsent` in the payload to
`createInsiderSignup`. **The active backend DTO does not whitelist this field**
(global validation uses `whitelist: true` / `forbidNonWhitelisted`), so turning
this on today would mean the checkbox's value is silently dropped server-side —
recording a consent choice that's never actually persisted. Coordinate with
the backend branch before enabling.

## 6. Backend contract this frontend now assumes

`POST /api/prelaunch/insiders` is expected to return a **generic** response
that does not confirm whether the email already existed:

```json
{ "success": true, "message": "Check your email for your Insider details." }
```

`createInsiderSignup()` in `src/lib/api.ts` only reads an optional `message`
string (tolerating both a flat body and a `{ data: { message } }` wrapper) —
it does not depend on `id`, `firstName`, `referralCode`, `inviteLink`,
`foundingPosition`, `duplicate`, or any other field from the old contract.
**If the merged backend response shape differs meaningfully from this**,
recheck `InsiderSignupResult` and `createInsiderSignup` in `src/lib/api.ts`
before relying on this branch as-is. See
`CLAUDE_FRONTEND_PRODUCTION_REPORT.md` → "Backend contract assumptions" for
the full list.

## 7. Build

```bash
pnpm --filter @vendorapp/web run lint
pnpm --filter @vendorapp/web run typecheck
pnpm --filter @vendorapp/web run test        # vitest run — no Docker/Postgres needed
pnpm --filter @vendorapp/web run build
```

Run these scoped to the web package specifically. The **root** `pnpm test`
script is API-focused (`docker:up` → `db:migrate` → API Jest/E2E) and will
hang or fail if Docker isn't running — that's very likely what "Vitest hangs"
referred to in the original audit, not an actual problem in the web test
suite itself. The web suite (`apps/web`) completes in well under a minute and
needs no external services.

## 8. Staging QA checklist

- [ ] `next build` succeeds with `NEXT_PUBLIC_API_BASE_URL` pointed at the
      staging API.
- [ ] Load `/` — hero, ticker, promise, founding, signup, footer all render;
      no console errors.
- [ ] Confirm ticker/footer/countdown launch-date copy agree with each other
      (all "coming soon" if `NEXT_PUBLIC_LAUNCH_DATE` is unset; all showing
      the same date if it is set).
- [ ] Submit the signup form with a real staging email → API returns the
      generic success contract → redirected to `/confirmed` with **no query
      string**.
- [ ] Submit the same email a second time → identical success experience,
      nothing in the UI indicates it was a duplicate.
- [ ] Load `/confirmed` directly with no query parameters → renders the
      generic acknowledgement (no error, no redirect).
- [ ] Trigger a rate-limit response (6 rapid submissions) → friendly
      "submitting a little too fast" message, not a raw 429 body.
- [ ] Disconnect network mid-submit → friendly "couldn't reach Vendr"
      message.
- [ ] Set `NEXT_PUBLIC_SIGNUP_ENABLED=false`, rebuild, reload `/#join` →
      "reopening shortly" notice, no form, no network call on load.
- [ ] `/privacy` shows the draft banner (until §3 is resolved).
- [ ] Footer has no "Confirmation screen" link in a production build
      (`NODE_ENV=production` — check the built output, not `next dev`).
- [ ] Keyboard-only pass: Tab to the role dropdown, Enter/Space to open,
      Arrow keys move between options, Escape closes and returns focus to
      the trigger.
- [ ] `prefers-reduced-motion: reduce` in devtools → curtain loader, hero
      entrance, cursor, and WebGL light field all stand down.
- [ ] Responsive pass at 375px, 768px, 1440px — no horizontal scroll, nav/
      signup form usable at all three.

## 9. Production verification (post-deploy)

- [ ] `curl -I https://<domain>/` returns the expected security headers
      (HSTS, `X-Frame-Options: DENY`, etc. — see `next.config.ts`).
- [ ] `GET /robots.txt` and `GET /sitemap.xml` resolve and list only `/` and
      `/privacy` (not `/confirmed` or `/insider/[code]`).
- [ ] Confirm the Pages dev drawer (`DevRouteDrawer`) is **not** visible —
      it self-disables when `NODE_ENV === "production"`.
- [ ] Confirm the CSP is still `Content-Security-Policy-Report-Only` (not
      silently promoted to enforcing) unless a deliberate, tested decision
      was made to enforce it — see §10.
- [ ] Smoke-test one real signup end-to-end and confirm the welcome email
      arrives (backend-owned, but worth a joint check).

## 10. CSP status (reviewed, not changed)

`next.config.ts` currently ships `Content-Security-Policy-Report-Only` with
`'unsafe-inline'` on `script-src`/`style-src`. This hardening pass reviewed
but did **not** flip it to enforcing, because:

- Next.js injects inline hydration `<script>` data on every page.
- The landing page uses extensive inline `style={{...}}` (cursor-follow,
  WebGL hero, scroll-linked CSS variables) that would be blocked by a
  tightened `style-src`.
- There is no CSP violation-report receiver configured, so switching to
  enforcing mode blind — with no observability into what it would break —
  risks silently breaking the site in production.

**Migration plan, if/when prioritized:**
1. Stand up a report endpoint (or a third-party CSP report collector) and
   point `report-uri`/`report-to` at it.
2. Run report-only in production for at least a few days of real traffic;
   review violations.
3. Move inline styles that can be static to CSS classes; for the handful
   that must stay dynamic (cursor position, WebGL uniforms), evaluate
   nonce- or hash-based allowances.
4. Only then flip `script-src`/`style-src` to drop `'unsafe-inline'` and
   promote the header to enforcing, behind its own QA pass (this is a
   "break the site" risk if rushed — treat it as its own change, not a
   drive-by toggle).

## 11. Rollback

This is a static Next.js frontend with no database migrations of its own.
Rollback is redeploying the previous build/commit on whatever host serves
`apps/web` (Vercel project `vendorapp-web` per the audit, or wherever this
is actually deployed). There is no destructive or one-way change in this
branch — reverting is a plain redeploy.
