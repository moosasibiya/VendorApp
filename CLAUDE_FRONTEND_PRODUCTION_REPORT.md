# Vendr Frontend Production Hardening — Report

**Branch:** `prod/frontend-hardening` (based on `chore/ui-driven-cleanup` @ `d8c6304`)
**Scope:** `apps/web` only. No `apps/api/**`, `apps/api/prisma/**`, or backend
CI/infrastructure files were modified.
**Companion doc:** `docs/PRODUCTION_FRONTEND_RUNBOOK.md`
**Source audit:** `VENDR_FULL_PRODUCTION_DISCOVERY.md`

---

## 1. Executive summary

Vendr's frontend is still exactly what it was before this pass: a prelaunch
landing site, Insider/waitlist signup, referral capture, a confirmation
screen, and a countdown. **No marketplace, auth, booking, messaging,
payments, or archived functionality was restored or touched.**

What changed is how that frontend behaves and what it claims:

- The signup flow and `/confirmed` page no longer depend on or expose any
  personal data via the browser — they're built against the safe, generic
  backend contract (`{ success: true, message? }`) instead of the old
  duplicate-email-revealing response.
- Public copy across the hero, promise, founding, and ticker sections no
  longer states escrow, payment protection, full refunds, 48-hour payouts,
  "verified" as a live capability, real contracts, reduced commission, or
  permanent founding status as current fact — each is now explicitly framed
  as planned/in-progress.
- The stale `01/07/2026` date is gone; ticker, footer, and countdown all
  derive from the same `getLaunchDate()` source and agree with each other.
- The public footer no longer exposes an internal preview link.
- A `/privacy` content-approval gate, a `NEXT_PUBLIC_SIGNUP_ENABLED` launch
  gate, hardened CSRF handling, hardened referral storage, and several
  concrete accessibility/motion fixes were added.
- Every check that could be run locally passes: lint, typecheck, the full
  Vitest suite (42/42), and `next build`.

This is a hardening pass, not a redesign — the premium visual direction,
animations, layout, and typography are untouched except where a fix required
touching the same file (e.g. copy changes inside existing components).

---

## 2. Files changed

**New:**
- `apps/web/src/lib/feature-flags.ts` — `isSignupEnabled()`, `isMarketingConsentFieldEnabled()`
- `apps/web/src/lib/referral-storage.ts` — hardened `vendr_ref` read/write/expiry
- `apps/web/src/lib/referral-storage.test.ts`
- `apps/web/src/lib/api.test.ts` — CSRF retry/caching behaviour
- `apps/web/src/content/legal/privacy-content.ts` — centralized privacy copy + `DRAFT`/`APPROVED` gate
- `docs/PRODUCTION_FRONTEND_RUNBOOK.md`
- `CLAUDE_FRONTEND_PRODUCTION_REPORT.md` (this file)

**Modified:**
- `apps/web/src/lib/api.ts` — generic signup contract, CSRF hardening, friendly error mapping
- `apps/web/src/components/landing/VendrSignup.tsx` — generic success, launch gate, config-driven phone field, listbox a11y, consent copy
- `apps/web/src/components/landing/VendrSignup.test.tsx` — rewritten for the new contract
- `apps/web/src/app/(landing)/confirmed/page.tsx` — fully parameter-free
- `apps/web/src/app/(landing)/confirmed/page.test.tsx` — rewritten, no router/searchParams mocking needed
- `apps/web/src/app/(landing)/insider/[code]/page.tsx` — uses hardened referral storage
- `apps/web/src/app/(landing)/privacy/page.tsx` — driven by `content/legal/privacy-content.ts`
- `apps/web/src/app/(landing)/page.tsx`, `apps/web/src/app/layout.tsx` — metadata claim fixes
- `apps/web/src/components/landing/VendrFooter.tsx` — dynamic launch date, preview link removed
- `apps/web/src/components/landing/VendrTicker.tsx` — dynamic launch date, claims reframed
- `apps/web/src/components/landing/VendrHero.tsx`, `VendrPromise.tsx`, `VendrFounding.tsx` — claims reframed
- `apps/web/src/components/landing/VendrFounding.test.tsx` — not touched by this pass (pre-existing change from earlier session work)
- `apps/web/src/components/dev/DevRouteDrawer.tsx` — simplified now that `/confirmed` needs no params
- `apps/web/src/components/global/CursorEffects.tsx` — pauses its rAF loop in background tabs
- `apps/web/.env.example` — documents the two new flags
- `apps/web/eslint.config.mjs`, `apps/web/src/app/globals.css`, `VendrLanding.tsx`, `VendrLoader.tsx`, `VendrFoundingBar.tsx` (new), `VendrFoundingGrid.tsx` (deleted) — **pre-existing from earlier session work, not part of this hardening pass**; left as-is per "respect current UI/design work."

Not touched: anything under `apps/api/**`, `.github/workflows/**`, `docker-compose.yml`, root `.env.example`, `PRELAUNCH_RELEASE_CHECKLIST.md`.

---

## 3. Signup UX changes

- **Generic contract only.** `createInsiderSignup()` returns
  `{ success: true, message?: string }` and reads nothing else. It tolerates
  a flat body or a `{ data: { message } }` wrapper.
- **No more inline PII-revealing success view.** The old `SuccessView`
  (rendered referral code, invite link, referral count, and branched on
  `duplicate`) is gone. Success now shows "You're on the list — redirecting…"
  and navigates to `/confirmed` immediately.
- **Redirect is `router.push("/confirmed")`** — no query string, ever.
- **Signup launch gate.** `isSignupEnabled()` (default `true`) gates the whole
  form; when `false`, the section shows a static "reopening shortly" notice
  instead of collecting anything.
- **Phone field is config-driven** (`PHONE_FIELD_MODE`, currently
  `"required"`, preserving today's behaviour) so a future founder decision to
  make it optional/remove it is a one-line change, not a rewrite. The active
  backend DTO still requires phone — don't change this without a matching
  backend change.
- **Marketing-consent checkbox** exists but is rendered only behind
  `isMarketingConsentFieldEnabled()` (default off), and its value is only
  added to the payload when that flag is on — see §11 backend assumptions.
- **Consent copy** no longer claims unqualified "POPIA compliant" processing,
  and no longer promises "product updates" the backend has no way to send
  (there is no campaign sender). It now states plainly: Insider Programme
  management, confirmation email, referral tracking, with a link to
  `/privacy`.
- **Friendly, non-leaky errors** via `describeSignupError()`: network
  failure, rate-limit (429), CSRF failure (403), and 5xx all get distinct,
  actionable copy that never echoes raw status codes, stack traces, or
  duplicate-status.
- **Accessible role listbox**: arrow-key navigation between options
  (Up/Down/Home/End), focus moves into the listbox on open, and focus
  returns to the trigger on close (Escape or selection) — none of this
  existed before.

---

## 4. Confirmation/privacy changes

- `/confirmed` takes **no search params** and needs none — it dropped the
  `useSearchParams`/redirect-if-missing logic entirely, because there is no
  longer anything to gate: nothing personal is ever rendered there. It's now
  a fully static route (`next build` reports it as prerendered `○`, not
  dynamic).
- Removed: personal founding position (`#042`), referral code display,
  invite-link display, copy buttons, and the "Founding · Vol.01" referral
  card — none of that data exists in the safe contract.
- Content is generic: "You're on the list", "Check your email — if you're
  eligible, your Insider details and referral link will be on their way",
  and a "What happens next" section reworded to point at email rather than
  on-page data.
- Visual language is unchanged from the previous design-consistency pass:
  same shared background layers, nav, panel styling, and reused
  `VendrCountdown`/`VendrFooter` components.
- `/privacy` is now driven by `content/legal/privacy-content.ts` with a
  `PRIVACY_CONTENT_STATUS: "DRAFT" | "APPROVED"` flag and a defensive
  `isPrivacyContentApproved()` check that also scans for leftover
  `[PENDING...]` placeholders — flipping the status alone can't make
  placeholder text present as approved. Status remains `"DRAFT"`; no legal
  text was invented.

---

## 5. Public claims removed/qualified

All reframed to explicitly planned/in-progress language, matching the
audit's P0-2 evidence exactly:

| Old claim | Where | New framing |
|---|---|---|
| "The trusted marketplace for verified photographers..." | Hero | "We're building South Africa's marketplace for verified photographers... designed to end ghosting and scams." |
| "Your payment is protected... full refund" | Promise (client card) | "Vendr is being built so clients can book with confidence... protection against no-shows, designed in from day one." |
| "Vendr-backed delivery guarantee" | Promise (client bullets) | "Delivery protections we're designing in" |
| "Paid within 48 hours" | Promise (creative card) | "fast, predictable payouts" |
| "Contracts, milestones & escrow — handled" | Promise (creative bullets) | "Contracts, milestones & escrow — in design" |
| "Escrowed payments" / "Real contracts" | Ticker | "Safer payments, on the way" / "Structured bookings, on the way" |
| "founding status. Forever." | Founding heading | "founding recognition." (no permanence claim) |
| "Reduced commission" | Founding lead | "Priority consideration. Insider recognition." (no financial guarantee) |
| "to get verified faster" | Signup social-follow note | "for the earliest updates" (verification isn't an active process) |
| Marketplace metadata (layout/page `<meta>`, OpenGraph, Twitter) | `layout.tsx`, `page.tsx` | All now say "coming soon" / "building" instead of asserting the marketplace exists today |

Both feature-card bullet lists now sit under an explicit "What we're building
toward:" line, so the whole list reads as planned capability, not live fact.

---

## 6. Browser-storage changes

- **`vendr_ref` (referral code)**: now `{ code, storedAt, v: 1 }` JSON,
  validated against the backend's actual `PREFIX-SUFFIX` code shape,
  expires after 30 days, and is wiped on any corruption (including a
  pre-hardening plain-string value) rather than throwing. Cleared on
  successful signup, same as before.
- **CSRF cookie**: client no longer treats the hardcoded cookie name as the
  primary source of truth. It caches the token returned by
  `GET /api/auth/csrf` in memory and only falls back to guessing the cookie
  name if a response genuinely has no JSON body.
- No new storage was added. `vendr:intro-seen` (sessionStorage) is untouched.
- No analytics, tracking, or cookie-consent banner was added — there's still
  nothing non-essential to gate behind consent (confirmed during this pass;
  see audit §9).

---

## 7. Error/accessibility improvements

- Signup errors are mapped to friendly copy per failure class (network,
  rate-limit, CSRF, 5xx, validation) — see §3.
- CSRF failures are retried **exactly once** with a fresh token before
  surfacing an error — handles session expiry/API restart/first-load races
  without looping.
- Role listbox: arrow-key navigation, `Home`/`End`, focus-into-listbox on
  open, focus-return-to-trigger on close.
- `VendrFounding`'s live count-up number no longer has `aria-live="polite"`
  directly on it — that was causing every intermediate value during the
  1.8s count-up animation (0, 1, 2, 3…) to be announced to screen readers.
  The settled value is still announced once, via `VendrFoundingBar`'s
  existing `role="status"` caption.
- `SignupPausedNotice` and the success state both use `role="status"`;
  errors use `role="alert"`; the loading state already had an
  `aria-live="polite"` region — all preserved/consistent.

Not fixed (documented, not silently ignored): color-contrast review of
`--v-muted-dim` against the dark background wasn't changed, because doing so
is a design-system color decision (redesign territory), not a mechanical
fix. Flagging for design sign-off rather than unilaterally recoloring.

---

## 8. Performance/motion changes

- `CursorEffects`' `requestAnimationFrame` loop now checks
  `document.hidden` (via a `visibilitychange` listener) and skips its work
  while the tab is backgrounded, matching the pattern the WebGL light field
  already used. Cleanup on unmount already existed and is unchanged.
- No other animation loop needed the same fix: the WebGL light field already
  gated on `document.hidden`; `useMagnetic`/`useScrollReveal`/`useInViewOnce`
  are all event-driven or one-shot (no continuous loop to pause).
- `prefers-reduced-motion` was already respected everywhere it needed to be
  (cursor, magnetic buttons, WebGL, curtain loader, count-up); this pass
  didn't find a gap here beyond what's listed above.

---

## 9. Tests added/changed

- `VendrSignup.test.tsx` — rewritten for the generic contract (no more
  duplicate-flag fixtures); added: signup-disabled state, rate-limit error,
  network error, CSRF-failure error copy, arrow-key listbox navigation,
  focus-return on Escape. 20 tests, all passing.
- `confirmed/page.test.tsx` — rewritten with zero mocking (no
  router/searchParams needed): asserts generic content renders, no
  fabricated position/code/link, no duplicate/existing-member language, and
  that Home/Sign-up links resolve correctly.
- `lib/referral-storage.test.ts` — new: round-trip, sanitization of garbage
  input, expiry, corrupted-value handling, no-PII assertion.
- `lib/api.test.ts` — new: single-fetch happy path, one-retry-on-403 with
  token refresh, never-more-than-one-retry, network-failure friendly
  message.
- `VendrFounding.test.tsx` — untouched; still passes (the `aria-live`
  removal doesn't change any text-content assertion it makes).

**Investigated the "Vitest hangs" finding from the audit:** the web suite
itself (`pnpm --filter @vendorapp/web run test`, i.e. `vitest run`) completed
in 18–35s across many runs in this session, with no hangs, no open handles,
and no watch mode. The most likely explanation for the original hang is
running the **root** `pnpm test` script instead, which chains
`docker:up && db:migrate && ...` for the API — that will hang indefinitely if
Docker isn't running, and has nothing to do with the web Vitest config. No
global timeout was raised to paper over this; the runbook (§7) now states
the correct scoped command explicitly.

**Final suite result:** 6 test files, 42/42 passing.

---

## 10. Commands run/results

```
pnpm --filter @vendorapp/web run typecheck   → clean, no errors
pnpm --filter @vendorapp/web run lint        → clean, no warnings/errors
pnpm --filter @vendorapp/web run test        → 6 files, 42/42 passed
pnpm --filter @vendorapp/web run build       → succeeded (Next.js 16.2.12, Turbopack)
```

Build route output confirms `/confirmed` is now static (`○`), `/insider/[code]`
remains dynamic (as expected — it reads the URL param), `/robots.txt` and
`/sitemap.xml` are present and were already correct (see §12).

No `apps/api` command was run as part of this pass (out of scope).

---

## 11. Remaining backend dependencies

- **The generic signup contract** (§ "Backend contract assumptions" below)
  needs to match what actually ships on `prod/backend-hardening`. If the
  field name, wrapper shape, or status codes differ meaningfully, update
  `InsiderSignupResult`/`createInsiderSignup` in `apps/web/src/lib/api.ts`.
- **`marketingConsent` DTO support** — frontend is ready behind a flag; do
  not enable `NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED` until the backend
  whitelists the field.
- **CSRF cookie-name independence** — frontend now trusts the JSON token
  primarily; this should already be compatible with whatever cookie name the
  backend configures, but worth a joint smoke test post-merge.
- **429/403/5xx response shapes** — `describeSignupError()` keys off HTTP
  status only, not response body content, so it should be robust to backend
  wording changes, but a joint QA pass on real error responses is still
  worthwhile.

---

## 12. Remaining founder/legal decisions

Unchanged from the audit — this pass makes the frontend capable of behaving
correctly once these are decided, but doesn't (and can't) decide them:

1. Legal entity, Information Officer, and physical/contact details for
   `/privacy`.
2. When to flip `PRIVACY_CONTENT_STATUS` to `"APPROVED"` (requires actual
   counsel-reviewed copy, not placeholders).
3. Whether to set `NEXT_PUBLIC_SIGNUP_ENABLED=false` now, given the audit's
   "not ready for public PII collection" verdict, versus leaving it enabled
   while §12.2 is in progress — see runbook §4.
4. Whether phone number stays mandatory (backend DTO still requires it;
   frontend is ready to relax this once the API contract changes).
5. Whether/when to enable optional marketing consent (needs backend DTO
   support first).
6. The actual new launch date (still intentionally unset everywhere).
7. Everything else already listed in the audit's §30 "Questions for the
   founder" that this pass has no authority or information to answer
   (entity registration, hosting topology, DPAs, retention periods, the
   destructive-migration production state, etc. — all backend/legal, not
   frontend).

---

## 13. Staging frontend checklist

See `docs/PRODUCTION_FRONTEND_RUNBOOK.md` §8 for the full checklist
(signup happy path, duplicate-email indistinguishability, rate-limit/network/
CSRF error states, launch-gate disabled state, keyboard/reduced-motion pass,
responsive pass at 375/768/1440px).

## 14. Production frontend checklist

See `docs/PRODUCTION_FRONTEND_RUNBOOK.md` §9 (security headers, robots/
sitemap accuracy, dev drawer invisibility, CSP still report-only unless
deliberately promoted, end-to-end signup smoke test).

## 15. Merge notes for the backend branch

- No file conflicts expected: this branch touches only `apps/web/**`,
  `docs/PRODUCTION_FRONTEND_RUNBOOK.md`, and this report at the repo root.
- The one coupling point is the signup response shape — see §11 and the
  assumptions below. Recommend both branches' authors diff the actual
  shipped response against `InsiderSignupResult` before merging either into
  `main`.
- `docs/PRODUCTION_FRONTEND_RUNBOOK.md` and `CLAUDE_FRONTEND_PRODUCTION_REPORT.md`
  are new files at paths the backend branch shouldn't also be writing to;
  if it created its own equivalents, reconcile by keeping both (frontend vs.
  backend runbooks) rather than overwriting one with the other.

---

## 16. Final audit sign-off (per finding, against `VENDR_FULL_PRODUCTION_DISCOVERY.md`)

Frontend-relevant findings only. "NOT APPLICABLE" below means the finding is
entirely backend/infra/legal and has no frontend surface to fix — it does
not mean the underlying issue is resolved.

| Finding | Status | Note |
|---|---|---|
| P0-1: placeholder privacy page | **PARTIAL** | Content-approval gate + defensive placeholder check built (§4); actual legal copy is a founder/legal deliverable this pass can't invent |
| P0-2: unsupported marketplace/payment/verification claims | **FIXED** | Every claim cited in the audit's own evidence (escrow, refund, guarantee, 48hr, reduced commission, permanent status) reframed — §5 |
| P1-1: duplicate-email PII disclosure | **BLOCKED BY BACKEND** (frontend side FIXED) | Frontend no longer requests, stores, or displays any of the previously-leaked fields and treats new/duplicate identically; the actual leak is server-side and depends on `prod/backend-hardening` shipping the generic response |
| P1-2: no data-subject rights workflow | **NOT APPLICABLE** | Requires backend endpoints (access/correction/deletion) that don't exist; no frontend UI can substitute for a missing API |
| P1-3: `apps/api/data/users.json` | **NOT APPLICABLE** | Backend repo-hygiene item, outside `apps/web` |
| P1-4: destructive migration state | **NOT APPLICABLE** | Backend/database concern |
| P1-5: mandatory phone/IP/UA, no retention policy | **PARTIAL** | Phone collection is now config-driven client-side (§3), ready to relax; actual retention policy and IP/UA collection are backend-owned |
| P1-6: no CAPTCHA/email verification; fail-open rate limit | **NOT APPLICABLE** | Entirely server-side controls |
| P2-1: PII in `/confirmed` query params | **FIXED** | §4 |
| P2-2: API over-discloses fields | **BLOCKED BY BACKEND** (frontend side FIXED) | Frontend reads nothing beyond an optional `message`; whether the backend still *sends* extra fields is its call |
| P2-3: non-durable welcome email | **NOT APPLICABLE** | Backend/mailer concern |
| P2-4: CSP report-only, unsafe-inline | **PARTIAL** | Reviewed; migration plan documented (runbook §10); not flipped to enforcing without a report receiver and dedicated QA pass, per the audit's own caution against blind enforcement |
| P2-5: log retention/redaction | **NOT APPLICABLE** | Backend/infra logging |
| P2-6: proxy trust / cookie SameSite topology | **NOT APPLICABLE** | Deployment topology, backend-configured |
| P2-7: low-entropy, name-derived referral codes | **NOT APPLICABLE** | Code generation is server-side; frontend now validates the expected shape defensively but doesn't generate codes |
| P2-8: thin operational resilience (monitoring/backups) | **NOT APPLICABLE** | Backend/infra |
| P2-9: bundled marketing-consent copy | **FIXED** | Consent copy reworded (§3); optional separate consent checkbox built behind a flag pending backend DTO support |
| P3: scaffold `Hello World` root endpoint | **NOT APPLICABLE** | Backend |
| P3: `/auth/csrf` naming | **NOT APPLICABLE** | Backend |
| P3: stale `01/07/2026` date | **FIXED** | §5, ticker/footer/countdown now share one source |
| P3: public confirmation-screen preview link | **FIXED** | §4 / runbook §9 |
| P3: hardcoded CSRF cookie name on the client | **FIXED** | §6 |
| P3: exact signup count with public caching | **NOT APPLICABLE** | Caching behavior is backend-owned; frontend only displays what `/prelaunch/stats` returns |
| Testing: Vitest "hangs" | **FIXED** (root-caused) | Web suite itself doesn't hang; root `pnpm test` targets the API/Docker instead — see §9 |
| Robots/sitemap accuracy | **ALREADY CORRECT** | `robots.ts`/`sitemap.ts` already existed and already listed only `/` and `/privacy`; verified, not modified |

---

## BACKEND CONTRACT ASSUMPTIONS

Listed so both branches can be reconciled before merging into `main`.

### `POST /api/prelaunch/insiders`

- **Request body unchanged**: `firstName`, `lastName`, `email`,
  `phoneNumber`, `userType` (`"CLIENT" | "ARTIST"`), optional `referredBy`.
  `marketingConsent` is only ever sent when
  `NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED=true` (default off).
- **Assumed success response** (any 2xx): a JSON body containing an optional
  `message: string`, either flat (`{ success: true, message }`) or wrapped
  (`{ data: { message } }`). No other field is read. Extra/unknown fields are
  tolerated and ignored.
- **Assumed behavior**: a duplicate email and a new signup produce the
  **same** response shape and the **same** HTTP success status — the
  frontend has no branch for "duplicate" anymore and will treat both
  identically. If the backend still distinguishes them via status code or a
  `duplicate` field, the frontend will silently ignore that distinction
  (which is the intended, safe behavior) — but confirm this is actually the
  backend's intent and not an oversight.
- **Assumed error statuses**: `400` (validation — message shown to user
  as-is), `403` (CSRF — retried once with a fresh token, then shown as
  "session timed out" if it fails again), `429` (rate limit — friendly
  copy), `5xx` (friendly generic copy), network failure/status `0`
  (friendly "couldn't reach Vendr" copy). If the backend introduces a new
  meaningful status code (e.g. a distinct code for "referral invalid"),
  it will currently fall through to the generic 400/500 handling —
  acceptable but worth a joint review.

### `GET /api/auth/csrf`

- **Assumed response**: `{ csrfToken: string }` in the JSON body, plus a
  `Set-Cookie` for the double-submit cookie. The frontend no longer assumes
  a specific cookie name — it reads the JSON `csrfToken` as the source of
  truth and only falls back to guessing the cookie name
  (`vendrman_csrf`) if a response has no parseable JSON body.
- **Assumed idempotency**: calling this endpoint again after a `403` on a
  write returns a *new*, valid token usable immediately for a retry. If the
  backend's CSRF issuance has any cooldown/rate-limit of its own, the retry
  in `lib/api.ts` could itself get rate-limited — worth confirming this
  endpoint isn't behind the same 5-req/60s limiter as signup.

### `GET /api/prelaunch/stats`

- **Unchanged** from before this pass: `{ data: { insiderCount: number,
  total: number } }`. Only consumed by `VendrFounding.tsx` for the public
  aggregate "X of 100" display — no per-user data, no changes made or
  assumed here.
