# Vendr Codebase Audit

**Audit date:** 2026-08-23
**Branch audited:** `prod/frontend-hardening` (working tree as of this audit, including uncommitted changes shown in `git status`)
**Scope:** Full repository, read-only. No files were modified, no dependencies installed, no migrations or destructive commands run. This document is the only write produced by this audit.

---

## 1. Stack & Tooling

**Monorepo:** pnpm workspaces (`pnpm-workspace.yaml`: `apps/*`, `packages/*`) + Turborepo (`turbo.json`: `dev`, `build`, `lint`, `typecheck` pipelines). Package manager pinned to `pnpm@11.13.0` (`package.json`), Node `>=20`.

**Workspace members:**
- `apps/api` — NestJS 11 backend. Prisma 6 ORM over PostgreSQL. Jest for unit/e2e tests. Built with `nest build`.
- `apps/web` — Next.js 16.2.12 (App Router) + React 19.2.4 frontend. Tailwind CSS 4. Vitest + Testing Library for tests. TypeScript throughout.
- `apps/mobile` — stub only. `package.json` scripts are placeholders (`"Mobile dev (Expo) will be added in Phase 4"`); no source files exist.
- `packages/shared` — stub package (`src/index.ts` is `export {};`). Not imported by `apps/api` or `apps/web` (verified by grep) — dead workspace member.

**Key dependencies:**
- API: `@nestjs/*` 11, `@prisma/client`/`prisma` 6, `class-validator`/`class-transformer`, `resend` (email), `@upstash/redis` (rate limiting), `rxjs`.
- Web: `next` 16.2.12, `react`/`react-dom` 19.2.4, `tailwindcss` 4, `lucide-react`, `material-symbols`, `vitest`, `@testing-library/*`.

**Build tooling:** Turborepo orchestrates `dev`/`build`/`lint`/`typecheck` across workspaces; `packages/shared` builds via `tsup`.

**Deployment configuration:**
- `vercel.json` (repo root): `installCommand: pnpm install`, `buildCommand: pnpm --filter @vendorapp/web build`, `outputDirectory: apps/web/.next` — the web app deploys to Vercel.
- `.vercel/project.json` present — a Vercel project is already linked.
- `docker-compose.yml` (repo root): local-only Postgres 16 + Redis 7, explicitly commented "do not deploy this compose file... in any shared or internet-reachable environment" (default Postgres password, no Redis auth).
- CI: `.github/workflows/ci.yml` (dependency audit via `pnpm audit --audit-level=high`, then lint/typecheck/unit-test/build for `apps/api` and `apps/web` independently) and `.github/workflows/api-e2e.yml` (spins up a Postgres service container, runs `prisma migrate deploy`, then the API e2e suite).
- `pnpm-workspace.yaml` also carries dependency `overrides` with inline justification comments for several CVE backports (`ws`, `esbuild`, `postcss`, `fast-uri`, `brace-expansion`, `sharp`) — a `minimumReleaseAgeExclude` pin, and `allowBuilds` entries for native/postinstall packages.

**Repo layout:** monorepo, `apps/*` + `packages/*`, standard Next.js `src/app` App Router structure in `apps/web`, standard NestJS module structure (`*.module.ts`/`*.controller.ts`/`*.service.ts`) in `apps/api`.

**Environment variable names referenced** (names only — no values reproduced):
- Root `.env.example`: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `REDIS_PORT`, `DATABASE_URL`, `DIRECT_URL`, `WEB_ORIGIN`, `NEXT_PUBLIC_WEB_URL`, `NEXT_PUBLIC_API_BASE_URL`, `RESEND_API_KEY`, `EMAIL_FROM`.
- `apps/api/.env.example`: `DATABASE_URL`, `DIRECT_URL`, `CSRF_COOKIE_NAME`, `CSRF_COOKIE_SAME_SITE`, `CSRF_COOKIE_SECURE`, `CSRF_COOKIE_DOMAIN`, `WEB_ORIGIN`, `RESEND_API_KEY`, `EMAIL_FROM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RATE_LIMIT_KEY_PREFIX`, `TRUST_PROXY`, `NODE_ENV`; `PORT` is read directly in `src/main.ts`.
- `apps/web/.env.example`: `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_WEB_URL`, `NEXT_PUBLIC_LAUNCH_DATE`, `NEXT_PUBLIC_SIGNUP_ENABLED`, `NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED`; `DEV_PREVIEW_MODE` is passed through by `next.config.ts` but has no active consumer.
- Stale names that appear **only** in `apps/api/README.md` (not read by any current code — confirmed against `src/config/env.validation.ts` and `src/env.ts`): `JWT_SECRET`, `SESSION_SECRET`, `API_PORT`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `RESET_TOKEN_PEPPER`, `BACKUP_CODE_PEPPER`, `JWT_EXPIRES_IN` — leftover documentation from the removed auth system (see §5, §10).

**Git state note:** two stale worktrees exist on disk — `.worktrees/backend-hardening` and `.worktrees/prelaunch-release-candidate` — each a full checkout (with its own `node_modules`) of another branch. They are not part of this branch's tree and were not audited in depth; flagged for hygiene in §10.

---

## 2. Frontend Map

`apps/web/src/app` (Next.js App Router). Two route groups exist:

### `(landing)` — the only production-linked, search-indexed surface
- `/` — `src/app/(landing)/page.tsx` — composed of `VendrHero`, `VendrPromise`, `VendrFounding` + `VendrFoundingBar`, `VendrSignup`, `VendrTicker`, `VendrFooter`, `VendrNav`, `VendrCountdown`, `VendrLoader`, `VendrSectionIndicator` (all in `src/components/landing/`).
- `/confirmed` — `src/app/(landing)/confirmed/page.tsx` — static, parameter-free acknowledgement page (deliberately carries no query string/PII, see §6).
- `/insider/[code]` — `src/app/(landing)/insider/[code]/page.tsx` — referral-capture redirect to `/#join`.
- `/privacy` — `src/app/(landing)/privacy/page.tsx`, content sourced from `src/content/legal/privacy-content.ts` (status: DRAFT, see §6/§10).
- Layout: `src/app/(landing)/layout.tsx` (passthrough wrapper only).

### `(app)` — an unlinked, robots-disallowed, dev-preview app shell (mock-data only, no backend calls)
Reachable only by direct URL or via the dev-only `DevRouteDrawer` (self-disables when `NODE_ENV === "production"`, `src/components/dev/DevRouteDrawer.tsx`). Explicitly documented as not-yet-linked in `docs/ARCHIVE.md`, and excluded from `robots.ts`/`sitemap.ts`.
- `/explore`, `/explore/[category]`
- `/services/[slug]`
- `/creators/[username]`
- `/saved`
- `/messages`, `/messages/[conversationId]`
- `/bookings`, `/bookings/[bookingId]`
- `/profile`
- `/settings`, `/settings/account`, `/settings/notifications`, `/settings/privacy`, `/settings/profile`, `/settings/security`
- Layout: `src/app/(app)/layout.tsx` — renders `AppHeader`/`DesktopNav`/`MobileNav` (`src/components/app-shell/`), wraps children in `SavedProvider` (`src/lib/saved-store.tsx`), sets `robots: { index: false, follow: false }` on its metadata. Also has group-scoped `not-found.tsx` and `loading.tsx`.

**Root layout** (`src/app/layout.tsx`): loads all fonts, mounts `CursorEffects` and `DevRouteDrawer` globally.

**Navigation:** `src/components/app-shell/nav-items.ts` defines 5 primary destinations (Explore/Saved/Messages/Bookings/Profile) for `DesktopNav`/`MobileNav` — not reachable from the live `(landing)` funnel today.

**Shared components / design system:** `src/components/ui/*` (`Avatar`, `Button`, `CategoryChip`/`CategoryIcon`/`CategoryNav`, `EmptyState`, `ErrorState`, `FilterBar`, `LoadingState`, `PageContainer`, `RatingStars`, `SaveButton`, `SearchBar`, `SectionHeader`, `StatusBadge`) plus feature-scoped CSS Modules (`cards.module.css`, `messages.module.css`, `settings.module.css`, `ui.module.css`, etc.) and Tailwind CSS 4 / `globals.css`. No component documentation or Storybook exists.

**State management:** local React state/hooks throughout; one context provider, `SavedProvider` (`src/lib/saved-store.tsx`), for saved-items state; a small non-React store (`src/components/landing/runwayStore.ts`) for landing-page scroll state. No Redux/Zustand/React Query or similar.

**API client approach:** `src/lib/api.ts` is a thin `fetch` wrapper — not React Query/SWR — implementing CSRF double-submit token handling (fetch/cache/retry-once logic) and typed only for the two live endpoints (`createInsiderSignup`, `fetchInsiderStats`). **The `(app)` shell does not use this client at all** — every page there reads through `src/lib/mock-data/index.ts`, a set of `async` functions returning static in-memory arrays, so nothing under `/bookings`, `/explore`, `/messages`, etc. talks to any backend today.

---

## 3. Backend Map

`apps/api/src`, NestJS. Modules wired in `src/app.module.ts`: `PrismaModule`, `RateLimitModule`, `SecurityModule`, `PrelaunchModule`; controllers `AppController` (default Nest scaffold "Hello World" stub, unused by the frontend) and `HealthController`.

**Endpoints** (global prefix `/api`, set in `src/main.ts`):
| Method & path | Controller | Purpose |
|---|---|---|
| `GET /api` | `app.controller.ts` | Nest scaffold default, not called by the frontend |
| `GET /api/health/live` | `health/health.controller.ts` | Liveness — no dependency checks |
| `GET /api/health` | `health/health.controller.ts` | Readiness — runs `SELECT 1` against Postgres |
| `GET /api/auth/csrf` | `security/csrf.controller.ts` | Mints CSRF cookie + returns token JSON. No session/user concept despite the `auth` path segment (kept for frontend URL compatibility — see `docs/ARCHIVE.md`) |
| `POST /api/prelaunch/insiders` | `prelaunch/prelaunch.controller.ts` | The only public write endpoint — insider/waitlist signup |
| `GET /api/prelaunch/stats` | `prelaunch/prelaunch.controller.ts` | Public founding/insider count, 10s in-process cache |

**Services:**
- `PrelaunchService` (`prelaunch/prelaunch.service.ts`) — signup creation, dedupe-by-email, referral validation/crediting, live founding-position ranking, stats caching.
- `MailerService` (`mailer/mailer.service.ts`) — Resend-backed, one template (`sendInsiderWelcome`).
- `RateLimitService` (`rate-limit/rate-limit.service.ts`) — Upstash Redis (atomic Lua `INCR`+`EXPIRE` script) with an in-memory fallback.
- `PrismaService` (`prisma/prisma.service.ts`) — connect-with-retry (exponential backoff + jitter) and graceful shutdown.

**Background jobs:** none. No queue, cron, or worker infrastructure exists anywhere in the repo.

**Email sending:** transactional only, via Resend (`mailer/mailer.service.ts`). A single email (`sendInsiderWelcome`) is sent fire-and-forget after a successful, non-duplicate signup; failures are caught and logged rather than failing the signup request.

**Third-party integrations:** Resend (email) and Upstash Redis (rate limiting) — both optional in local dev, both required in production (`src/config/env.validation.ts` throws at startup if missing when `NODE_ENV=production`). No payment provider, SMS provider, or analytics/tracking SDK exists anywhere in `apps/api` or `apps/web` (grep-verified).

**Cross-cutting middleware** (`configureApp` in `src/main.ts`): CORS allowlist derived from `WEB_ORIGIN`; security headers (HSTS in production, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'`); request-id assignment + structured JSON request logging; double-submit CSRF check enforced on every unsafe HTTP method; global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`); `GlobalExceptionFilter` (`common/filters/http-exception.filter.ts`) normalizing NestJS `HttpException`s and Prisma errors into one consistent JSON error shape.

---

## 4. Data Model

**ORM:** Prisma 6. Schema at `apps/api/prisma/schema.prisma`. Database: PostgreSQL (`DATABASE_URL`/`DIRECT_URL`).

**Current schema — exactly one model:**

`PrelaunchLead` (`@@map("prelaunch_leads")`):
| Field | Notes |
|---|---|
| `id` | `cuid()`, PK |
| `email`, `emailNormalized` | both unique |
| `name`, `firstName`, `lastName` | |
| `phoneNumber` | free text |
| `userType` | enum `PrelaunchInsiderUserType`: `CLIENT` \| `ARTIST` |
| `referralCode` | unique |
| `referredBy` | nullable, references another lead's `referralCode` (no DB-level FK) |
| `instagramFollowed`, `tiktokFollowed` | booleans |
| `insiderStatus` | enum `PrelaunchInsiderStatus`: `PENDING` \| `VERIFIED` |
| `referralCount` | int, incremented atomically |
| `referralCreditedAt`, `verifiedAt` | nullable timestamps |
| `verifiedBy` | nullable string |
| `interestType` | enum `PrelaunchLeadInterest`: `CREATIVE` \| `CLIENT` \| `AGENCY` \| `GENERAL` |
| `source`, `ipAddress`, `userAgent` | signup metadata |
| `createdAt`, `updatedAt` | |

No relations — a single table, no foreign keys, no other models.

**Migration state:** 14 migrations in `apps/api/prisma/migrations/`. History shows a full marketplace/auth schema was built out over time — `users`, `artists`, `bookings`, `reviews`, `messages`, `conversations`, `notifications`, `agencies`, `categories`, `media_uploads`, `auth_audit_events`, `booking_status_history`, `booking_audit_events`, `artist_tier_definitions`/`artist_tier_snapshots`, PayFast payment fields, `system_settings`, `sequence_counters`, `password_reset_tokens` — and then deliberately dropped in `20260715120000_drop_marketplace_and_auth_tables` (with an explicit "HUMAN MUST REVIEW BEFORE MERGE" warning in the migration file itself). Payment integration (PayFast) was removed one migration earlier still (`20260501120000_remove_payfast_payment_integration`), before the broader drop. `prelaunch_leads` was created in `20260428120000_add_prelaunch_leads` and extended in `20260501133000_add_insider_programme_fields`. `migration_lock.toml` pins the `postgresql` provider. `schema.prisma` matches the final migration state — no drift detected between schema and migrations by inspection.

**Frontend "shadow" data model:** `apps/web/src/lib/mock-data/types.ts` defines a parallel, backend-unconnected type set (`Category`, `Creator`, `Service`, `Review`, `Booking`, `Message`/`Conversation`, `CurrentUser`) consumed only by the unlinked `(app)` route group's static arrays (`mock-data/{categories,creators,services,reviews,bookings,messages,current-user}.ts`). These are UI mockups with no Prisma-backed counterpart of any kind.

---

## 5. Auth

**There is currently no authentication system in the live product.** Confirmed by: `app.module.ts` imports no auth module; `schema.prisma` has no `User`/session/credential model; no JWT/session/cookie login code exists in `apps/api/src`. `docs/ARCHIVE.md` documents that a full auth system (password login with timing-safe comparison and a decoy-hash path, Google OAuth with HMAC-signed state, MFA/backup codes, password reset) was built and then archived — recoverable via `git checkout archive/marketplace-v1`.

**What remains:** `GET /api/auth/csrf` (`security/csrf.controller.ts`) issues a double-submit CSRF cookie/token pair to protect the one public write endpoint. It establishes no session, identity, or authorization context — it is pure CSRF plumbing that happens to live at an `/auth/*` path for frontend URL compatibility.

**Authorization/roles:** none enforced server-side. The only "role" concept is `PrelaunchLead.userType` (`CLIENT`|`ARTIST`), a self-declared label on a waitlist signup with no authentication behind it.

**Creator-vs-client separation:** not implemented in the backend beyond that same self-declared enum value. The frontend's `(app)` shell models a single `accountType: "client" | "creator"` on its mock `CurrentUser` type (`lib/mock-data/types.ts`) but has no real login, session, or role-switching — it hardcodes exactly one user (`lib/mock-data/current-user.ts`).

**Age gating:** none. No date-of-birth/age field or 18+ check exists anywhere in the signup DTO, form, or schema (grep-verified across `apps/api` and `apps/web`).

---

## 6. Feature Inventory

### Waitlist signup
- UI: `src/components/landing/VendrSignup.tsx`, mounted at `#join` on the landing page.
- Fields: `firstName`, `lastName`, `email`, `phoneNumber` (all required, validated client- and server-side), a role selector (client/creative → mapped to `CLIENT`/`ARTIST`), and an optional referral code carried from `localStorage`.
- API: `POST /api/prelaunch/insiders` → `prelaunch.service.ts#createInsider`.
- Server validation: `prelaunch/dto/create-insider.dto.ts` (class-validator decorators) plus a stricter phone regex re-check inside the service; the global `ValidationPipe`'s `forbidNonWhitelisted: true` rejects any extra field (test-covered).
- Idempotency: unique constraint on `email`/`emailNormalized`; a repeat signup returns the same generic success with an internal `duplicate: true` flag — never surfaced to the browser (see contract below).
- Response contract: deliberately generic (`{ success: true, message? }` only). The richer object the service builds internally (`id`, `referralCode`, `inviteLink`, `foundingPosition`, `duplicate`, etc.) is **not** relied upon by the frontend client (`lib/api.ts#createInsiderSignup` only reads `message`), and the post-signup redirect target `/confirmed` is parameter-free — no PII or programme state travels through the browser/URL/history.

### Public signup counter
- `GET /api/prelaunch/stats` → `{ insiderCount, total: 100 }`; `insiderCount = count(where source='INSIDER_PROGRAMME')`; 10-second in-process TTL cache; `Cache-Control: public, max-age=10`.
- Rendered by `components/landing/VendrFounding.tsx` + `VendrFoundingBar.tsx` as an animated "X / 100" counter and progress bar.

### Founding 100 logic — **not independent of the public counter**
"Founding" is the *same* `insiderCount` used for the public counter, clamped for display via `Math.min(100, insiderCount)` in `VendrFounding.tsx` (`FOUNDING_TOTAL = 100`), and the backend's `total: 100` is a hardcoded constant in `prelaunch.service.ts#getStats`, not a capacity field. There is no separate "founding member" flag, cutoff timestamp, or benefits record on `PrelaunchLead` — every lead with `source='INSIDER_PROGRAMME'` counts toward both numbers identically. Once signups exceed 100, nothing in the schema would capture who the first 100 actually were.

### Referrals
- Capture: `/insider/[code]/page.tsx` stores the code via `lib/referral-storage.ts` (a versioned `localStorage` entry with 30-day TTL and regex validation) and redirects to `/#join`; `VendrSignup` reads it back and sends it as `referredBy`.
- Server: `prelaunch.service.ts` validates the code exists, rejects self-referral, and atomically increments `referralCount` + sets `referralCreditedAt` via a single raw SQL `UPDATE` — guarded against double-crediting on retries/races by the email unique constraint (covered by dedicated concurrency e2e tests in `apps/api/test/prelaunch.e2e-spec.ts`).
- Ranking: `foundingPosition` is computed live on every read (never stored) by counting leads ranked ahead on `(referralCount desc, createdAt asc, id asc)`.
- This is a **raw counter + live rank, not a lifecycle** — there is no referred → onboarded → accepted → first-paid-booking → reward state machine, no booking system yet for a "first paid booking" event to exist, and no reward model beyond list position.

### Marketing consent
- The DTO (`create-insider.dto.ts`) has no `marketingConsent` field, and the global `ValidationPipe` (`forbidNonWhitelisted: true`) would reject it if sent — confirmed by an e2e test asserting an unrecognized field returns 400.
- The frontend checkbox exists in `VendrSignup.tsx` but is gated behind `NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED` (`lib/feature-flags.ts`), which defaults to `false` and is explicitly documented (`docs/PRODUCTION_FRONTEND_RUNBOOK.md` §5) as unsafe to enable until the backend accepts the field.
- **Net effect: marketing consent is not collected or stored anywhere today.** Joining the waitlist is the only consent-adjacent action recorded, and there is no schema field that would represent consent separately from waitlist membership even if the flag were flipped on.

### Phone number collection
Required on every signup (`phoneNumber`, 7–32 chars, DTO validation + a stricter regex re-check in the service). Stored as free text on `PrelaunchLead.phoneNumber`. Phone collection and the marketing-consent checkbox are fully independent code paths — but since consent is never actually persisted (above), every phone number collected today has no consent flag recorded alongside it at all.

### Transactional emails
`mailer/mailer.service.ts`, Resend-backed. One email, `sendInsiderWelcome`, sent fire-and-forget after a successful non-duplicate signup, containing the referral code and invite link. Falls back to a logged no-op in non-production when `RESEND_API_KEY`/`EMAIL_FROM` are unset; throws at send-time in production if unset (and `env.validation.ts` also enforces both as required at startup in production).

### Payment-related code
**None exists in the active codebase.** Historical PayFast fields were added (`20260314123000_add_payfast_payment_fields`) and fully removed (`20260501120000_remove_payfast_payment_integration`) before the broader marketplace drop. No Stripe/Paystack/Yoco/Ozow/PayFast references remain anywhere outside migration history (grep-verified across `apps/`).

---

## 7. Terminology In Use

- **Backend enums use two different words for the same audience within one schema file:** `ARTIST` (`PrelaunchInsiderUserType`) vs `CREATIVE` (`PrelaunchLeadInterest`).
- **Frontend UI copy** uses "Creative" (`VendrSignup.tsx` role label "Creative — I want to be booked"; `VendrPromise.tsx` "For creatives" card).
- **Frontend mock-data model** uses `Creator` (`lib/mock-data/types.ts`, `creators.ts`, `CreatorCard.tsx`, `CreatorActions.tsx`, the `/creators/[username]` route) and `CurrentUser.accountType: "client" | "creator"`.
- Net result: the same role is `ARTIST` at the API/DTO layer, `CREATIVE` at the interest-type/copy layer, and `creator` in the `(app)` shell's data model, routes, and components — three terms with no shared vocabulary or mapping.
- **"Booking"** is used consistently wherever it appears — the mock `(app)` shell (`Booking` type, `/bookings` routes, `BookingListItem`/`BookingsView`) and the (now-dropped) historical schema (`bookings` table, `BookingStatus` enum). No use of "job" or "order" as a domain term.
- **"Insider" vs "waitlist"**: the product is publicly branded "Insider Programme" (copy, referral emails, `/insider/[code]` route) while the code/docs consistently call the underlying mechanism "waitlist"/"prelaunch" (`PrelaunchModule`, `prelaunch_leads` table, both docs files). This is a consistent public-name/internal-name split, not a conflict.
- **Brand name has four spellings**: `vendorapp`/`@vendorapp/*` (package names, DB name), "Vendr Studios"/"VendrStudio" (marketing copy, welcome email), "Vendr" (the `(app)` shell's page-title metadata).
- **`verified`** is a static presentational boolean on the mock `Creator` type only (`lib/mock-data/creators.ts`) — not backed by any field, flow, or enum anywhere in the actual Prisma schema.

---

## 8. Health Baseline

All commands run scoped per-package, per `docs/PRODUCTION_FRONTEND_RUNBOOK.md` §7 guidance — the root `pnpm test` script runs `docker:up` + `db:migrate` + the Postgres-backed API e2e suite, which this read-only audit did not execute (no migrations/Docker state changes were made). `apps/api`'s own `lint` script runs `eslint --fix`; it was invoked here **without** `--fix` to keep the audit read-only.

**`apps/api`** (`pnpm --filter @vendorapp/api`):
| Check | Command | Result |
|---|---|---|
| Lint | `npx eslint "{src,apps,libs,test}/**/*.ts"` (no `--fix`) | **Clean** — zero errors/warnings |
| Typecheck | `pnpm run typecheck` (`tsc -p tsconfig.json --noEmit`) | **Clean** |
| Unit tests | `pnpm run test` (`jest`) | **1 suite / 1 test passed** (`app.controller.spec.ts` only — see §9 for coverage gaps) |
| Build | `pnpm run build` (`nest build`) | **Succeeded**, no errors |
| Not run | `pnpm run test:e2e` | Requires live Postgres + `prisma migrate deploy`; excluded under this audit's no-migration/no-Docker constraint |

**`apps/web`** (`pnpm --filter @vendorapp/web`):
| Check | Command | Result |
|---|---|---|
| Lint | `npx eslint` (package's own script — no `--fix` present) | **Clean** — zero errors/warnings |
| Typecheck | `pnpm run typecheck` (`tsc --noEmit`) | **Clean** |
| Unit tests | `pnpm run test` (`vitest run`) | **6 test files / 42 tests passed** |
| Build | `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api pnpm run build` (`next build`) | **Succeeded** — 19 routes generated (static + dynamic mix), no errors |

**Overall: every runnable check is green.** CI (`.github/workflows/ci.yml`, `api-e2e.yml`) mirrors this same command set plus `pnpm audit --audit-level=high` and the Postgres-backed e2e suite, neither of which this audit executed.

---

## 9. Existing Tests and Documentation

**Tests:**
- `apps/api`: `src/app.controller.spec.ts` (1 trivial unit test on the Nest scaffold's default controller — **no unit tests exist for `PrelaunchService`, `MailerService`, or `RateLimitService`**); `test/health.e2e-spec.ts` (2 tests); `test/prelaunch.e2e-spec.ts` (17 tests covering signup, CSRF enforcement, DTO validation, duplicate handling, per-IP rate limiting, and referral crediting including concurrency races). The e2e suite is where nearly all real backend behavior is verified, and it requires a live Postgres instance.
- `apps/web`: `src/lib/api.test.ts` (CSRF token lifecycle: fetch-once/reuse/refresh-once/never-loop, network-failure messaging), `src/lib/referral-storage.test.ts` (storage validation, expiry, corruption handling, no-PII-stored assertion), plus test files alongside `(landing)/confirmed/page.tsx`, `VendrFounding.tsx`, `VendrSectionIndicator.tsx`, and `VendrSignup.tsx` — 6 test files / 42 tests total, all scoped to the `(landing)` funnel. **Zero tests exist for the `(app)` shell** (bookings/explore/messages/etc.), consistent with it being an unwired, mock-data-only preview.

**Documentation:**
- `docs/PRODUCTION_FRONTEND_RUNBOOK.md` — current, detailed, frontend-scoped operational runbook (required env vars, the `/privacy` and signup launch gates, CSP status and migration plan, staging/production QA checklists, rollback notes).
- `docs/ARCHIVE.md` — explains the marketplace-v1 cleanup: what was removed vs. kept, why, and the CSRF-extraction fix rationale; points to the `archive/marketplace-v1` git tag for full recovery of anything removed.
- `apps/api/README.md` — **stale.** Describes a pre-cleanup backend (JWT auth, Google OAuth setup steps, `db:seed:core`/`db:import:users` scripts, `JWT_SECRET`/`GOOGLE_CLIENT_ID` env vars) that no longer exists in `app.module.ts`, `schema.prisma`, or `package.json` scripts. Actively misleading for onboarding (see §10).
- `apps/web/README.md` — unedited `create-next-app` boilerplate; no project-specific content.
- Root-level long-form reports (not under `docs/`): `CLAUDE_FRONTEND_PRODUCTION_REPORT.md`, `VENDR_FULL_PRODUCTION_DISCOVERY.md`, `PRELAUNCH_RELEASE_CHECKLIST.md`, `vendr-landing-context.md`, plus two `vendr-platform-audit-*.html` snapshots and a `.webm` recording — prior audit/hardening-pass artifacts (the discovery doc is dated 2 August 2026). Useful history, but not indexed from a root README (none exists) and not verified as current by this audit beyond what was independently re-checked in the sections above.
- `PRELAUNCH_RELEASE_CHECKLIST.md` correctly warns that `migrate:deploy` now includes the destructive marketplace-drop migration and must not be run against a database with live marketplace data without a verified backup and rollback plan — worth keeping visible ahead of any production deploy.

---

## Gap Analysis vs Target

| # | Target capability | Status | Evidence |
|---|---|---|---|
| 1 | Full managed booking lifecycle (brief→matching→booking→contract→payment→project→deliverables→approval→payout→review) | **MISSING** | `schema.prisma` contains only `PrelaunchLead`; the mock `Booking` type (`lib/mock-data/types.ts`) has a flat 4-value status with no contract/payment/deliverable/approval/payout concept and isn't wired to any backend. |
| 2 | Creator verification as a reviewed lifecycle (SUBMITTED/UNDER_REVIEW/CHANGES_REQUESTED/APPROVED/REJECTED/SUSPENDED) | **MISSING** | `verified: boolean` exists only as a hardcoded field on mock `Creator` objects (`lib/mock-data/creators.ts`); no such field/enum exists on `PrelaunchLead`. `insiderStatus` (PENDING/VERIFIED) is about insider-programme admission, not portfolio/creative review. |
| 3 | Founding 100 tracked separately from public signup counter, with benefits representable | **MISSING** | Both numbers are the same `count(source='INSIDER_PROGRAMME')` query (`prelaunch.service.ts#getStats`); "Founding" is a `Math.min(100, insiderCount)` display clamp (`VendrFounding.tsx`), not an independent membership set. No commission/badge/priority fields exist anywhere in the schema. |
| 4 | Referrals as a lifecycle (referred→onboarded→accepted→first-paid-booking→reward), non-cash rewards | **PARTIAL** | A real, well-tested referral mechanism exists (code generation, atomic crediting, live ranking) but it is a raw counter + rank, not a state machine; no booking system exists for a "first paid booking" event to occur, and no reward model exists beyond list position. |
| 5 | Provider-agnostic payment abstraction (no Stripe/Paystack/Yoco/Ozow coupling, no card data stored) | **MISSING** (by omission) | No payment code of any kind exists today (PayFast was built and then fully removed). Nothing to be coupled to a provider — but also nothing yet to guard against provider-specific creep when payments are rebuilt. |
| 6 | Payout eligibility state machine (DELIVERED/REVIEWING/APPROVED/PAYOUT_ELIGIBLE/PROCESSING/PAID, ~48h rule) | **MISSING** | No payout code, states, or timers exist anywhere in the schema or services. |
| 7 | Booking state machine with controlled transitions | **MISSING** | The historical `bookings`/`BookingStatus`/`booking_status_history`/`booking_audit_events` tables (which did model transitions with an audit trail) were dropped in `20260715120000_drop_marketplace_and_auth_tables`; nothing has replaced them. The current mock `Booking.status` is a loose string union with no transition guards. |
| 8 | Marketing consent stored explicitly, separate from waitlist membership; phone not implying consent | **MISSING** | The DTO/schema has no consent field at all; the frontend checkbox is feature-flagged off (`NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED=false` default) and would be rejected by `forbidNonWhitelisted` validation if enabled today. Phone numbers are mandatory with no consent flag alongside them. |
| 9 | 18+ age gating anywhere users register | **MISSING** | No date-of-birth/age field or check exists in the signup DTO, form, or schema (grep-verified). |
| 10 | POPIA-aligned patterns: purpose limitation, data minimisation, deletion/retention, audit trail | **PARTIAL** | Positive: signup response hardened to stop leaking duplicate-email/PII state to the browser; `/confirmed` is parameter-free; referral storage holds only a code client-side; `/privacy` structurally refuses to claim "approved" while placeholders remain. Missing: no deletion/erasure endpoint for `PrelaunchLead`, no documented/enforced retention period, no audit-trail table for lead record access/changes (the old audit tables were dropped and never replaced), and the privacy policy itself is still unapproved placeholder text. |
| 11 | Legal entity name and privacy/legal contact addresses configurable, not hardcoded | **PARTIAL** | `privacy-content.ts` correctly treats every legal detail as a `[PENDING APPROVED LEGAL COPY]` placeholder rather than hardcoding something wrong — but there is no configuration mechanism (env var/CMS/settings table) either; values are plain TS constants awaiting hand-editing. |
| 12 | Multi-role user architecture (client and creator not mutually exclusive) | **MISSING** | `PrelaunchLead.userType` is a single enum value per lead; no auth/user system exists for concurrent roles at all; the `(app)` shell's `CurrentUser.accountType` is likewise one field on one hardcoded mock user. |

---

## 10. Issues (classified)

**BLOCKER**
- None identified that would block the current, narrow prelaunch-waitlist product from operating as designed today.

**HIGH**
- **Committed credential material:** `apps/api/data/users.json` is tracked in git (with history) and contains user records including `passwordSalt` and `passwordHash` fields, left over from the removed auth system. It is orphaned — nothing in current source reads this file, and the `db:import:users` script that once consumed it no longer exists in `apps/api/package.json` (it's referenced only in the stale README, §9/§10) — but the credential material still sits in the working tree and in git history. One record's `fullName` plausibly identifies a real individual. Recommend confirming with the repo owner whether this is disposable test data, then either deleting it and scrubbing history or documenting why it's safe to retain — not attempted here per this audit's read-only scope.
- **No marketing-consent capture despite mandatory phone collection** (Gap #8): every signup today collects a phone number with no accompanying consent record of any kind, which is a POPIA/lawful-basis exposure the moment any communication beyond the one transactional welcome email is considered.
- **`/privacy` is DRAFT while live signups collect PII under it:** `content/legal/privacy-content.ts` has `PRIVACY_CONTENT_STATUS = "DRAFT"` with placeholder text in every section, while `VendrSignup.tsx` actively collects name/email/phone. `docs/PRODUCTION_FRONTEND_RUNBOOK.md` §4 already flags this as an open founder decision (gate signups via `NEXT_PUBLIC_SIGNUP_ENABLED=false` or get the policy approved) — it remains open as of this audit.

#### Remediation status — `apps/api/data/users.json` (2026-08-23)

- **Removed from the working tree on 2026-08-23** (`git rm -r apps/api/data`) and `apps/api/data/` added to the root `.gitignore` so the path cannot silently return.
- Confirmed by grep before removal: nothing in current source, scripts, or CI reads this path — the only remaining references anywhere in the repository were documentation (`apps/api/README.md`, since corrected — see §9) and this audit's own prior write-up. Two stale git worktrees on disk (`.worktrees/backend-hardening`, `.worktrees/prelaunch-release-candidate`) carry the same stale README text but were checked and do **not** contain their own copy of the data file; they are separate checkouts of other branches and were not modified by this remediation (out of scope for this branch).
- **STILL PRESENT IN GIT HISTORY.** Removing the file from the working tree does not remove it from any commit that already exists. Anyone with clone access to this repository (or a fork, cached copy, or CI artifact taken before 2026-08-23) can still recover the file's contents from history. This is an owner-level decision and action, not something performed as part of this pass, because it rewrites history and requires force-pushing and coordinating every collaborator's local clone.
- **Because the auth system that would consume these credentials has been fully removed** (`docs/ARCHIVE.md`), the `passwordHash`/`passwordSalt` values in that file are dead — they cannot be used to authenticate against anything this codebase runs today. **They remain personal data under POPIA regardless** (name, username, email address, account type, and a hash/salt pair tied to an identifiable person), so the retention/exposure risk is a privacy issue, not an active-credential-compromise issue.

**If/when the repo owner decides to purge history, the sequence is:**

*Preferred — `git filter-repo`:*
```bash
# 1. Take a full backup/mirror clone first — filter-repo rewrites history destructively.
git clone --mirror <repo-url> vendorapp-backup.git

# 2. In a fresh clone (not your working copy), strip the path from all history:
git clone <repo-url> vendorapp-purge
cd vendorapp-purge
git filter-repo --path apps/api/data/users.json --invert-paths

# 3. Point at the real remote (filter-repo removes the origin remote by design) and force-push every branch/tag:
git remote add origin <repo-url>
git push origin --force --all
git push origin --force --tags
```

*Alternative — BFG Repo-Cleaner:*
```bash
# 1. Backup first, same as above.
git clone --mirror <repo-url> vendorapp-purge.git
cd vendorapp-purge.git

# 2. Delete the file from every commit:
bfg --delete-files users.json vendorapp-purge.git

# 3. Clean up refs and force-push:
git reflog expire --expire=now --all
git gc --prune=now --aggressive
git push --force
```

**Required follow-up after either method:**
1. Force-push is mandatory (`--force --all --tags` for filter-repo, or the final `push --force` for BFG) — this rewrites every commit hash after the purge point.
2. Every collaborator (and CI/CD credential caches, if any pipeline cached a clone) must delete their local clone and re-clone fresh — a `git pull` on an old clone will resurrect the purged blob and can silently re-push it.
3. Any GitHub/GitLab pull requests referencing pre-purge commit SHAs will show as unmerged/conflicting after the rewrite and need to be recreated from the new history.
4. Treat the exposed hashes as compromised regardless of purge timing — this data has already been in git history and any clone taken before the purge retains it; a purge stops *future* exposure, it does not undo past exposure.

#### History purge executed and pushed — 2026-08-24 (`prod/frontend-hardening` only — see caveat below)

- **Purged from local history on 2026-08-24** using `git filter-repo --path apps/api/data/users.json --invert-paths --force`, run directly against this working copy (not a side clone) after a full verified backup bundle was taken first. `--force` was required because filter-repo refuses to run against anything it doesn't recognize as a freshly packed clone; the backup bundle exists precisely so that override is safe.
- **Backup bundle:** `/c/Users/moosa/Desktop/Dev/vendr-backup-2026-08-24.bundle` (`git bundle create ../vendr-backup-2026-08-24.bundle --all`, verified with `git bundle verify` — reports "the bundle records a complete history" and captures all 8 local branches, all `origin/*` remote-tracking refs, the `archive/marketplace-v1` tag, and both linked worktrees' HEADs). Keep this file until the force-push below is confirmed on the remote, then it may be archived offline.
- **All commit hashes on every local branch prior to 2026-08-24 are invalidated.** This is not limited to `prod/frontend-hardening` — `git filter-repo` rewrites the whole object store, so `main`, `chore/audit-remediation`, `chore/ui-driven-cleanup`, `feat/marketplace-foundation-autonomous`, `ops/prod-env-workflow`, `prod/backend-hardening`, and `prod/prelaunch-release-candidate` all now have new commit hashes from their very first commit onward, even on commits that never touched the file. The `archive/marketplace-v1` tag was rewritten along with everything else. Commit count on `prod/frontend-hardening` is unchanged (59 → 59): no commit consisted *only* of changes to the purged file, so none were dropped outright — every commit was re-hashed, none was removed.
- **Verified post-purge:** `git log --all --full-history -- apps/api/data/users.json` returns nothing (fully gone from every ref); the current `prod/frontend-hardening` HEAD tree is byte-identical to its pre-purge tree (diffed directly against the backup bundle's copy of the branch — zero output); both linked worktrees (`.worktrees/backend-hardening`, `.worktrees/prelaunch-release-candidate`) came through with clean `git status` and their HEADs correctly repointed to the rewritten commits for their respective branches, not left dangling.
- **origin remote:** removed by `git filter-repo` as its own safety measure, then re-added pointing at the original URL. Nothing else about the remote configuration changed.
- **Pushed and remote-verified on 2026-08-24.** Owner-authorized `git push --force-with-lease=refs/heads/prod/frontend-hardening:9da09b6c7e57554579503777d43d98b1236eb531 origin prod/frontend-hardening` — the lease pinned to the exact pre-push remote SHA recorded moments earlier via `git ls-remote`, so the push would have safely aborted rather than clobbered anything if the remote had moved in between. GitHub accepted it: `+ 9da09b6...828416c prod/frontend-hardening -> prod/frontend-hardening (forced update)`. Verified the only way that counts — in a brand-new, throwaway `git clone --no-checkout` of the real GitHub URL (not the local repo, not the backup bundle): `git log --all --full-history -- apps/api/data/users.json` run scoped to `origin/prod/frontend-hardening` specifically returns nothing, and `git ls-remote origin refs/heads/prod/frontend-hardening` now reports the same SHA as local (`828416c...`).
- **Reconciliation is scoped to `prod/frontend-hardening` only — deliberately, not by oversight.** Before pushing, every other branch present on origin was checked for coverage (does its current remote tip exist in, and trace back to, the pre-purge backup bundle — i.e., would overwriting it be safe and not lose anything). Three same-name branches were technically coverable (`chore/ui-driven-cleanup`, `ops/prod-env-workflow`, and notably `main`), but **none of them were pushed**, because this entire remediation effort was never authorized for any branch but this one, and `main` in particular is exactly the kind of shared, default branch a force-rewrite must not touch without its own separate, explicit conversation. One of the three — `main` — turned out to have a commit on origin (`b951b628...`) that doesn't exist anywhere in the local repo or the backup bundle at all, meaning it has moved forward independently since the bundle was taken; it would not have been safely coverable even if it had been in scope. The 13 `dependabot/*` branches on origin have no local counterpart at all and were left untouched, as instructed.
- **Consequence: the leaked file is not yet fully gone from GitHub.** `git log --all --full-history -- apps/api/data/users.json` against the *entire* remote (not scoped to one branch) still finds it — reachable via `main`, `chore/ui-driven-cleanup`, `ops/prod-env-workflow`, and all 13 `dependabot/*` branches, none of which have been purged. `main` is the repository's default branch and the one anyone browsing or cloning this repo on GitHub sees first. **The credential-exposure risk this whole remediation exists to close is only closed on `prod/frontend-hardening`.** Purging `main` safely requires its own pass: first reconciling what commit(s) exist there that were never available locally (the coverage check above stopped at "not covered, do not touch" — it did not investigate what that divergent commit actually is), then a fresh backup, then the same filter-repo sequence, then its own explicit force-push authorization — none of which happened in this session.
- **Unreachable objects persist server-side.** Even on the one branch that was purged, the old blob isn't necessarily gone from GitHub's servers the instant the force-push lands — GitHub retains unreferenced objects until its own garbage collection runs (and any objects still reachable via `main`/the other branches above are, by definition, not unreachable at all yet). If the owner wants this expedited rather than waiting on GitHub's own gc cycle, GitHub support can be asked to force a prune.
- **The backup bundle itself contains the purged data** (that's the point of a backup) — `/c/Users/moosa/Desktop/Dev/vendr-backup-2026-08-24.bundle` should be moved to encrypted offline storage or deleted once the owner is fully done with this remediation (including, eventually, whatever happens with `main`), not left sitting on a local disk indefinitely.
- Every other existing clone or checkout of this repository — anyone else's machine, CI caches, another worktree elsewhere — is stale relative to `prod/frontend-hardening`'s rewritten history and must be deleted and re-cloned fresh, per the "Required follow-up" list above (a `git pull` against a stale clone of this branch will resurrect the purged blob locally, though it can no longer be pushed back — the lease would reject it unless force-pushed again).

**MEDIUM**
- `apps/api/README.md` documents a nonexistent backend (JWT auth, Google OAuth setup, seed/import scripts, unused env vars). A new engineer following it will hit missing scripts and undocumented failures.
- Root `Makefile`'s `db:seed` target calls `pnpm --filter @vendorapp/api run db:seed:core`, a script that does not exist in `apps/api/package.json` — `make db:seed` fails immediately.
- Terminology drift across three layers for one role concept — `ARTIST` (DTO/enum) vs `CREATIVE` (interest-type enum, UI copy) vs `Creator`/`creator` (frontend mock model, routes, components) — raises the risk of field-mapping bugs once a real backend is built for the `(app)` shell.
- The `(app)` shell (20+ routes, dozens of components across bookings/explore/messages/creators/services/saved/profile/settings) is fully built against static mock data with zero backend integration. This is intentional and documented (`docs/ARCHIVE.md`, `robots.ts`, `DevRouteDrawer` comments), but represents substantial frontend work with no corresponding API contract yet — all 12 gap items above sit between this UI and a shippable product.
- `packages/shared` is an empty, unused stub package retained from an earlier phase.
- `Content-Security-Policy-Report-Only` (not enforcing) with `'unsafe-inline'` on `script-src`/`style-src` (`next.config.ts`) — consciously deferred per `docs/PRODUCTION_FRONTEND_RUNBOOK.md` §10, but still an open hardening item.

**LOW**
- `apps/web/README.md` is unedited `create-next-app` boilerplate.
- `.worktrees/backend-hardening` and `.worktrees/prelaunch-release-candidate` are stale git worktrees left in the working directory (each with its own `node_modules` and copies of old report files) — a repo-hygiene/disk-space item, not a code issue.
- Several near-duplicate long-form report files live at the repo root instead of under `docs/` (`CLAUDE_FRONTEND_PRODUCTION_REPORT.md`, `VENDR_FULL_PRODUCTION_DISCOVERY.md`, `PRELAUNCH_RELEASE_CHECKLIST.md`, `vendr-landing-context.md`, two `vendr-platform-audit-*.html` files, one `.webm` recording) — historically useful but unindexed and increasingly superseded by this audit plus `docs/ARCHIVE.md`/`docs/PRODUCTION_FRONTEND_RUNBOOK.md`.
- Brand name has four spellings across the codebase (`vendorapp`, "Vendr Studios"/"VendrStudio", "Vendr") — cosmetic, but worth a single decision.

---

## 11. Recommended Next Steps

1. **Resolve the `apps/api/data/users.json` exposure first.** Confirm with the repo owner whether those are disposable test credentials or real ones, then either delete-and-scrub-history or explicitly document why it's safe to leave — before anything else on this list.
2. **Get a founder/legal decision on the `/privacy` DRAFT gate** (`docs/PRODUCTION_FRONTEND_RUNBOOK.md` §4): approve real POPIA copy, or set `NEXT_PUBLIC_SIGNUP_ENABLED=false`, given phone numbers are being collected live right now under a placeholder privacy policy with no marketing-consent record.
3. **Decide the real product-architecture question underlying most of the gap list:** is the `(app)` shell (bookings/explore/messages/etc.) the actual next phase, or a design exploration? That decision determines whether the 12 MISSING/PARTIAL gap items become the backend roadmap (auth, booking state machine, payments, payouts, verification lifecycle, referral lifecycle, multi-role users) or get shelved.
4. **Fix the two doc/script drifts that will actively confuse the next engineer:** rewrite `apps/api/README.md` to match current reality (or delete it in favor of `docs/ARCHIVE.md` + `docs/PRODUCTION_FRONTEND_RUNBOOK.md`), and fix or remove the Makefile's `db:seed` target.
5. **Treat the terminology drift (`ARTIST`/`CREATIVE`/`Creator`) as a naming decision to make once**, before it's baked into a real schema and API contract that would be harder to rename later.
6. **Consolidate the root-level report files into `docs/`** (or archive them) so there is one place a new engineer looks, rather than competing sources of truth at the repo root and in `docs/`.
