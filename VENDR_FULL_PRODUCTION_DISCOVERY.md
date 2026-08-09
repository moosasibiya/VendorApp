# Vendr Full Production Discovery

**Audit date:** 2 August 2026  
**Repository snapshot:** branch `chore/ui-driven-cleanup`, commit `d8c6304`  
**Scope:** complete read-only repository discovery, including current working-tree content, migrations, ignored environment-variable names/status, CI/deployment configuration, and the preserved `archive/marketplace-v1` Git tag. No production system or database was queried.  
**Legal caveat:** this is a technical readiness assessment, not legal advice. Counsel and the responsible Information Officer must decide legal sufficiency.

## Table of contents

1. [Executive assessment](#1-executive-assessment)
2. [Product: what Vendr is today](#2-product-what-vendr-is-today)
3. [Current user journeys and capability matrix](#3-current-user-journeys-and-capability-matrix)
4. [Technology stack](#4-technology-stack)
5. [Repository structure](#5-repository-structure)
6. [Database and migrations](#6-database-and-migrations)
7. [Personal-data inventory and data flows](#7-personal-data-inventory-and-data-flows)
8. [Waitlist / Insider Programme audit](#8-waitlist--insider-programme-audit)
9. [Cookies, browser storage, tracking, and analytics](#9-cookies-browser-storage-tracking-and-analytics)
10. [Third-party processors](#10-third-party-processors)
11. [Authentication and authorization](#11-authentication-and-authorization)
12. [Security audit](#12-security-audit)
13. [Privacy and POPIA readiness](#13-privacy-and-popia-readiness)
14. [Legal-page inventory](#14-legal-page-inventory)
15. [Archived marketplace legal architecture](#15-archived-marketplace-legal-architecture)
16. [Payments](#16-payments)
17. [Email and communications](#17-email-and-communications)
18. [User-generated content](#18-user-generated-content)
19. [Deployment and production operations](#19-deployment-and-production-operations)
20. [API inventory](#20-api-inventory)
21. [Public attack surface](#21-public-attack-surface)
22. [Testing](#22-testing)
23. [Dependencies](#23-dependencies)
24. [Git and code cleanliness](#24-git-and-code-cleanliness)
25. [What Vendr can know about a person today](#25-what-vendr-can-know-about-a-person-today)
26. [Current data-flow diagram](#26-current-data-flow-diagram)
27. [Launch-readiness checklist](#27-launch-readiness-checklist)
28. [Top 20 risks](#28-top-20-risks)
29. [Required actions](#29-required-actions)
30. [Questions for the founder](#30-questions-for-the-founder)
31. [Executive handoff for ChatGPT](#executive-handoff-for-chatgpt)

---

## 1. Executive assessment

Vendr is **currently a public prelaunch marketing site and referral waitlist for a planned South African creative-services marketplace**. It is not currently a functioning marketplace, classifieds product, dealership platform, vehicle platform, booking platform, or transaction platform. The active product serves clients and creative professionals (labelled `CLIENT` and `ARTIST`) who join an “Insider Programme.”

Only these user-facing routes are active: `/`, `/confirmed`, `/insider/[code]`, and `/privacy`. The active API exposes a root diagnostic response, two health endpoints, a CSRF-token endpoint, a public Insider signup endpoint, and public aggregate signup statistics. The current Prisma schema has one model: `PrelaunchLead`.

The former marketplace was for photographers, videographers, agencies, and clients—not vehicles. It contained authentication, profiles, bookings, messaging, reviews, administration, media metadata, commissions, payout workflow, disputes, notifications, and support. That source is preserved only in Git tag `archive/marketplace-v1`; a destructive migration drops all of its tables. No active code offers those capabilities.

### Overall launch verdict

**Not ready for public collection of personal information.** There are no identified P0 remote-code-execution or secret-exposure defects in active source, and `pnpm audit --audit-level=high` reported no known vulnerabilities on 2 August 2026. However, four launch-blocking issues remain:

1. The only Privacy Policy is explicitly marked as structural placeholder text and “not a binding policy.”
2. The public page makes concrete future-service claims—escrow, protected payments, full refunds, contracts, 48-hour payouts, a delivery guarantee, verification, and permanent founding benefits—while no active implementation or governing terms support those claims.
3. A duplicate signup keyed only by email returns the pre-existing lead’s full profile, including name, email, phone, role, referral data, status, timestamps, and computed position. This is an unauthenticated PII disclosure and email-enumeration path.
4. There are no self-service access, correction, deletion, export, objection, or unsubscribe mechanisms, no retention schedule, and no explicit/direct-marketing consent record.

### Evidence anchors

- **File:** `docs/ARCHIVE.md`  
  **Lines/function:** lines 3–17, 63–83  
  **Evidence:** identifies the live pages and states that marketplace/auth/bookings/messages/reviews/payments were removed and preserved under `archive/marketplace-v1`.
- **File:** `apps/api/prisma/schema.prisma`  
  **Lines/function:** lines 11–60  
  **Evidence:** one active database model, `PrelaunchLead`.
- **File:** `apps/web/src/app/(landing)/privacy/page.tsx`  
  **Lines/function:** lines 9–57, 183–203  
  **Evidence:** every policy section is pending legal copy; the displayed banner says it is a draft and non-binding.
- **File:** `apps/web/src/components/landing/VendrPromise.tsx`  
  **Lines/function:** lines 85–143  
  **Evidence:** public promises about contracts, payment protection, refunds, delivery guarantee, payouts, and escrow.
- **File:** `apps/api/src/prelaunch/prelaunch.service.ts`  
  **Lines/function:** `createInsider`, lines 64–70; `toInsiderResponse`, lines 260–298  
  **Evidence:** an email match enters the duplicate branch, which returns the complete existing profile without proof of email ownership.

---

## 2. Product: what Vendr is today

### 2.1 Current product

Vendr Studios markets a future “trusted marketplace” for verified South African photographers and videographers. Today, it provides:

- a cinematic public landing page;
- a countdown/TBA launch state;
- a public count of Insider signups, capped visually at a “Founding 100”;
- an Insider signup form for clients and creatives;
- referral-code capture and referral crediting;
- a confirmation page with position, code, and share link;
- a welcome email;
- a draft privacy route.

The user-facing copy repeatedly describes a marketplace, booking, escrow, contracts, verification, guarantees, and payouts, but those are **future product representations**, not current functionality.

**Evidence:** `apps/web/src/app/(landing)/page.tsx:4–22` calls Vendr a verified marketplace and says it is launching soon; `VendrHero.tsx:33–60` targets people who want to book creatives or be booked; `VendrPromise.tsx:85–143` describes the intended two-sided service; `VendrSignup.tsx:249–380` is the sole conversion flow.

### 2.2 Product classification

| Classification | Current status | Repository evidence |
|---|---:|---|
| Prelaunch / waitlist | **Currently implemented** | `/` form, `POST /api/prelaunch/insiders`, `PrelaunchLead` |
| Referral programme | **Currently implemented** | `/insider/[code]`, local storage, DB referral counts and ranking |
| Marketplace | **Marketing claim / archived implementation** | Current copy; active modules removed; Git archive retained |
| Classifieds | **Not evidenced** | No active or archived general listing model; archived product used artist profiles and bookings |
| Dealership / vehicle platform | **Not evidenced** | No vehicle, VIN, registration, dealer, inventory, or product-listing code found |
| Buyer/seller intermediary | **Planned equivalent for client/creative** | Planned model connects clients with service providers, not vehicle buyers/sellers |
| Booking/transaction platform | **Archived / represented as future** | Archived `Booking` model and services; no active routes |
| Payment processor / fund holder | **Not active; prior workflow concepts only** | Payment columns/provider work were removed; public copy still says escrow/protected payments |

### 2.3 Status definitions used in this report

- **Currently implemented:** reachable from active source and wired into the active modules.
- **Partially implemented:** active supporting code exists, but the end-to-end user/control/legal mechanism is incomplete.
- **Disabled/archived:** removed from the current tree or database schema and preserved only in migrations/Git history.
- **Planned/referenced only:** copy, enum fields, docs, or placeholders describe it without active implementation.

### 2.4 Current and implied user types

**Current data-level types:** `CLIENT` and `ARTIST` in `PrelaunchInsiderUserType`; the UI labels `ARTIST` as “Creative.” These are leads, not authenticated accounts.

**Implied/archived account roles:** `CLIENT`, `ARTIST`, `AGENCY`, and `ADMIN`; an older `AccountType` also used `CREATIVE`, `CLIENT`, `AGENCY`. Archived models and routes support agency owners, marketplace artists, clients, and admins.

**No current user account exists:** there is no active `User` model, auth module, session, role guard, or authenticated UI.

---

## 3. Current user journeys and capability matrix

### 3.1 Capability matrix

| User capability | Status today | Detail |
|---|---|---|
| Register an account | **Disabled/archived** | Only lead signup remains; auth signup was archived |
| Log in / log out | **Disabled/archived** | No active auth controller/service/session |
| Create a profile | **Disabled/archived** | Artist/client profile code removed |
| Edit personal information | **Missing** | No lead update endpoint or UI |
| Delete an account / lead | **Missing** | No current delete endpoint; manual DB deletion only |
| List vehicles/products | **Not implemented** | No vehicle/product schema or route |
| Create creative listing/profile | **Disabled/archived** | Archived artist profile functionality |
| Upload images/files | **Disabled/archived** | Archived media metadata; no active upload endpoint |
| Message another user | **Disabled/archived** | Archived conversations, messages, Socket.IO |
| Make offers | **Not implemented** | No offer model found |
| Book a creative | **Disabled/archived** | Archived booking workflow |
| Purchase/pay Vendr/pay another user | **Disabled/archived** | No active checkout/payment/provider code |
| Submit personal information | **Currently implemented** | First/last name, email, phone, role; IP/user agent automatic |
| Join waitlist/Insider Programme | **Currently implemented** | Public form and API |
| Receive email | **Currently implemented** | Immediate welcome email via Resend |
| Receive marketing/product updates | **Partially implemented / implied** | Form says data is used for product updates; no campaign sender or consent record |
| Refer others | **Currently implemented** | Referral URL, local storage, referral ranking |

### 3.2 Complete current journey

1. An unauthenticated visitor opens `/`. The Next.js landing page renders public marketplace promises and calls `GET /api/prelaunch/stats` for the Insider count.
2. The visitor selects “client” or “creative” and completes first name, last name, email, phone, and role.
3. A visitor arriving at `/insider/[code]` has the code uppercased and stored under `localStorage` key `vendr_ref`; the route then redirects to `/#join` without validating the code.
4. On submission, the browser fetches `GET /api/auth/csrf`. The API creates a random 32-byte hexadecimal token, sets a readable session cookie, and returns the same token in JSON.
5. The browser sends `POST /api/prelaunch/insiders` with JSON, cookies, and `X-CSRF-Token`.
6. Global DTO validation strips undeclared fields and rejects invalid declared fields. Service validation rechecks phone format.
7. The API rate-limits by IP to five requests per 60 seconds, using Upstash Redis when available and in-memory fallback on error.
8. The API validates referral existence and blocks self-referral. It checks for an existing normalized email.
9. For a new lead, Prisma creates the row in a transaction, atomically increments a valid referrer, computes a live rank, and returns the complete lead representation.
10. For an existing email, the API returns HTTP 201 success with `duplicate: true` and the complete existing lead representation.
11. A fire-and-forget Resend welcome email is initiated only for a new lead. Email failure is logged but does not fail signup.
12. The browser clears the referral key and navigates to `/confirmed` with referral code, invite link, first name, founding position, role, and duplicate flag in the URL query string.
13. The confirmation page displays the code/link/position and social links. No session or server verification protects the page; the query string is the state.

**Evidence:** `apps/web/src/lib/api.ts:37–158`; `apps/web/src/components/landing/VendrSignup.tsx:127–242`; `apps/web/src/app/(landing)/insider/[code]/page.tsx:6–26`; `apps/api/src/main.ts:101–138`; `apps/api/src/prelaunch/prelaunch.service.ts:31–167`; `apps/web/src/app/(landing)/confirmed/page.tsx:72–90`.

---

## 4. Technology stack

### 4.1 Monorepo/tooling

| Area | Technology / declared version | Purpose |
|---|---|---|
| Package manager | pnpm `11.13.0` | Workspace dependency management |
| Monorepo runner | Turborepo `^2.0.0` | dev/build/lint/typecheck orchestration |
| Runtime | Node.js `>=20` | Web and API runtime |
| Language | TypeScript `^5` / `^5.7.3` | Frontend/backend source |
| Shared package | `@vendorapp/shared`, tsup `^8.3.5` | Present but essentially empty (`src/index.ts`) |
| Mobile | Placeholder package only | Echo scripts say Expo will be added later |

### 4.2 Frontend

| Concern | Implementation |
|---|---|
| Framework | Next.js App Router `16.2.12` |
| UI runtime | React / React DOM `19.2.4` |
| Styling | Global CSS, inline React styles, Tailwind configuration and packages; no shadcn/component framework |
| Icons/fonts | `lucide-react ^0.562.0`, `material-symbols ^0.40.2`, `next/font/google` build-time font optimization |
| Animation | Custom CSS, `requestAnimationFrame`, IntersectionObserver, pointer effects, WebGL; no third-party animation package |
| Forms | Hand-written controlled React state; no form library |
| Validation | Hand-written browser regex/length checks; authoritative API uses class-validator |
| API client | Native `fetch` with credentials and double-submit CSRF |
| Analytics | None found |
| Error monitoring | None found |
| Authentication | None active |
| Browser persistence | One CSRF cookie, referral `localStorage`, intro `sessionStorage` |
| Testing | Vitest `^4.1.10`, Testing Library, jsdom |

**Evidence:** `apps/web/package.json:8–40`; `apps/web/src/lib/api.ts`; `VendrLanding.tsx`; `VendrLoader.tsx`.

### 4.3 Backend

| Concern | Implementation |
|---|---|
| Framework | NestJS `^11.0.1`, Express adapter |
| API architecture | REST JSON under global `/api` prefix |
| Validation | `class-validator ^0.14.2`, `class-transformer ^0.5.1`; global whitelist and rejection of extra fields |
| Database access | Prisma Client `^6.12.0` |
| AuthN/AuthZ | None active; standalone CSRF controller remains under `/auth` |
| CSRF | Double-submit cookie/header on every unsafe HTTP method |
| Rate limiting | Custom service, Upstash Redis `^1.35.6`, per-process memory fallback |
| Logging | Nest structured HTTP log with method, full path, status, duration, IP, request ID; exception stacks server-side |
| Email | Resend `^6.9.3`; welcome email only |
| Background jobs/queues | None; email is detached in-process, not durable |
| Files/images | None active; no upload/image-processing service |
| WebSockets | None active; Socket.IO code is archived |
| Health | Process liveness and PostgreSQL readiness endpoints |

### 4.4 Database and infrastructure

- **Database engine:** PostgreSQL.
- **ORM/migrations:** Prisma schema and timestamped SQL migrations.
- **Local services:** PostgreSQL 16 and Redis 7 Alpine in `docker-compose.yml`; these defaults are explicitly local-development-only.
- **Frontend deployment:** Vercel configuration exists and the checkout is locally linked to Vercel project `vendorapp-web`. This proves configuration/linkage, not current production status.
- **API hosting:** no Railway config, Dockerfile, Procfile, Fly, Render, Cloudflare, or server deployment manifest is present. Documentation says “deploy API” but does not identify the production host.
- **Database host:** not established by repository configuration. Ignored local `DATABASE_URL`/`DIRECT_URL` currently classify as local; values were not reported.
- **Redis:** Upstash REST integration is active in code and mandatory when `NODE_ENV=production`.
- **Email:** Resend is active in code and mandatory in production.
- **Supabase/AWS/Cloudflare:** no active integration found.

---

## 5. Repository structure

```text
VendorApp/
├─ .github/
│  ├─ workflows/ci.yml             # audit, lint, typecheck, unit test, build
│  ├─ workflows/api-e2e.yml        # Postgres-backed API E2E on PR/main
│  └─ dependabot.yml               # weekly npm and Actions updates
├─ apps/
│  ├─ api/
│  │  ├─ prisma/
│  │  │  ├─ schema.prisma          # one active PrelaunchLead model
│  │  │  └─ migrations/            # historical marketplace + destructive drop
│  │  ├─ src/
│  │  │  ├─ prelaunch/             # signup, referral, stats
│  │  │  ├─ security/              # CSRF token controller
│  │  │  ├─ rate-limit/            # Upstash/memory limiter
│  │  │  ├─ mailer/                # Resend welcome email
│  │  │  ├─ prisma/                # connection lifecycle/retry
│  │  │  ├─ health/                # live/readiness
│  │  │  ├─ common/filters/        # normalized error responses/logging
│  │  │  ├─ main.ts                # CORS, headers, logging, CSRF, validation
│  │  │  └─ app.*                  # module and public Hello World route
│  │  ├─ test/                     # health and prelaunch E2E
│  │  ├─ data/users.json           # dead tracked two-user credential-shaped data
│  │  └─ .env.example              # API variable names
│  ├─ web/
│  │  ├─ src/app/(landing)/        # /, /confirmed, /insider/[code], /privacy
│  │  ├─ src/components/landing/   # landing sections and form
│  │  ├─ src/components/dev/       # non-production route drawer
│  │  ├─ src/lib/                  # API client and launch-date logic
│  │  ├─ next.config.ts            # headers and report-only CSP
│  │  └─ vitest.config.ts          # unit/component tests
│  └─ mobile/package.json          # future placeholder only
├─ packages/shared/                # minimal buildable TS package
├─ docs/ARCHIVE.md                 # authoritative current/archive boundary
├─ PRELAUNCH_RELEASE_CHECKLIST.md  # deployment and operations runbook
├─ docker-compose.yml              # local PostgreSQL/Redis only
├─ vercel.json                     # frontend build/output settings
├─ package.json / pnpm-lock.yaml   # workspace versions/lock
└─ archived audit HTML/media       # prior reports and design artifact
```

There is no active `pages/`, general `server/`, upload directory, auth module, middleware file, legal document set beyond `/privacy`, Railway configuration, Dockerfile, or cron/queue configuration.

---

## 6. Database and migrations

### 6.1 Current data model: `PrelaunchLead`

**Purpose:** stores legacy prelaunch leads and current Insider Programme signups.

| Column | Type/constraint | Meaning / sensitivity |
|---|---|---|
| `id` | CUID, varchar(64), primary key | Internal identifier; personal-data link key |
| `email` | text, unique | Direct identifier/contact data |
| `emailNormalized` | text, unique | Lowercase duplicate of email; direct identifier |
| `name` | nullable text | Full name; created from first + last name |
| `firstName`, `lastName` | text, defaults empty | Direct identity data |
| `phoneNumber` | text, defaults empty | Direct contact data |
| `userType` | `CLIENT`/`ARTIST` | Stated role/interest |
| `referralCode` | unique text | Public/pseudonymous link code; generated partly from first name |
| `referredBy` | nullable text, indexed | Referrer’s code; logical relationship, not a foreign key |
| `instagramFollowed`, `tiktokFollowed` | booleans | Social-follow assertions; no current route sets them |
| `insiderStatus` | `PENDING`/`VERIFIED` | Programme/verification state; no active verifier route |
| `referralCount` | integer | Derived engagement/ranking data |
| `referralCreditedAt` | nullable timestamp | Referral attribution time |
| `verifiedAt`, `verifiedBy` | nullable | Verification metadata; no active write flow |
| `interestType` | creative/client/agency/general | Derived from current role or retained from legacy lead flow |
| `source` | varchar(64) | Current value `INSIDER_PROGRAMME`; legacy default `PRELAUNCH_PAGE` |
| `ipAddress` | nullable varchar(64) | Network identifier, automatically collected |
| `userAgent` | nullable text | Device/browser string, automatically collected |
| `createdAt`, `updatedAt` | timestamps | Activity/record timestamps |

**Relationships:** no Prisma relation exists. `referredBy` references another row’s `referralCode` only by service logic. Deleting a referrer would not cascade or null referred rows automatically.

**Deletion/retention:** Prisma can technically delete rows, and tests call `deleteMany`, but there is no production API/admin/self-service deletion path or retention job. Retention is therefore indefinite unless an operator manually deletes data.

**Evidence:** `apps/api/prisma/schema.prisma:11–60`; `apps/api/src/prelaunch/prelaunch.service.ts:84–127`.

### 6.2 Historical migrations

| Migration | Significance |
|---|---|
| `20260221130000_init_auth_users` | Created users with names, usernames, emails, password salts/hashes, lockout data |
| `20260221143000_add_artists_and_bookings` | Created artist and booking tables |
| `20260221200000_add_auth_security_features` | Added password reset, MFA secrets/backup hashes, auth audit IP/request metadata |
| `20260303093000_add_artist_onboarding_profiles` | Added biography, services, specialties, pricing, availability, portfolio links |
| `20260313153000_phase2_full_marketplace_schema` | Added agencies, categories, reviews, conversations, messages, notifications, reset tokens, media metadata, richer users/artists/bookings, payment fields |
| `20260314090000_add_booking_status_history` | Added booking status history |
| `20260314123000_add_payfast_payment_fields` | Added PayFast/provider lifecycle fields |
| `20260314170000_add_artist_profile_views` | Added artist profile-view metadata |
| `20260320120000_add_prelaunch_support_payout_tiers` | Added application pools, support/dispute data, payout state, settings, audit events, tier definitions/snapshots |
| `20260428120000_add_prelaunch_leads` | Created the only surviving table |
| `20260501120000_remove_payfast_payment_integration` | Removed provider/payment reference/timestamp columns, including a legacy Stripe-named column |
| `20260501133000_add_insider_programme_fields` | Expanded prelaunch lead into current Insider Programme model |
| `20260715120000_drop_marketplace_and_auth_tables` | Drops every marketplace/auth table and enum; explicitly preserves `prelaunch_leads` |

The destructive drop migration states it had not been run against shared/production when authored. The repository cannot establish whether it has since been deployed. If it has run, old marketplace data is no longer present in the database unless preserved in a backup. If it has not run, historical personal and transaction data may remain. This is a founder/operations question, not safely inferable from source.

### 6.3 Tracked legacy data file

`apps/api/data/users.json` is not referenced by active source but remains tracked. It contains two records with fields including names/usernames/emails and 128-character password hashes and salts. The email domains do not all match obvious reserved test domains, so the repository does not prove the records are synthetic. Values are intentionally omitted here. Treat this as potentially real personal/authentication data until verified and appropriately removed from current history under a reviewed procedure.

---

## 7. Personal-data inventory and data flows

| Data type | Collected from | Purpose in code/copy | Stored where | Sent to | Retention / deletion | Concern |
|---|---|---|---|---|---|---|
| First/last/full name | Signup form | Insider identity; greeting; referral prefix | PostgreSQL; first name also confirmation URL | API/DB host; Resend | Indefinite; manual DB only | No explicit consent record or self-service rights; URL exposure of first name |
| Email + normalized copy | Signup form | Uniqueness, contact, welcome email | PostgreSQL twice | API/DB host; Resend; non-prod logs if mail config absent | Indefinite; manual DB only | Duplicate endpoint exposes stored record; no verification or unsubscribe |
| Phone number | Signup form | Collected for prelaunch access; no downstream active use | PostgreSQL | API/DB host | Indefinite; manual DB only | Mandatory despite no operational use evidenced; data minimisation concern |
| Client/creative type | Form/CTA | Segment programme and derive interest | PostgreSQL; confirmation query | API/DB host; Resend input (though template not role-specific) | Indefinite | Segmentation without correction mechanism |
| Referral code | Server-generated from first-name prefix + pseudo-random suffix | Attribution, invite link, rank | PostgreSQL; browser URL/local storage; email | DB host, Vercel/browser logs, Resend, recipient/share targets | DB indefinite; local storage until signup/user clearing | Public code leaks part of first name; no expiry |
| `referredBy` | Referral URL/local storage/form request | Credit referrer | PostgreSQL | API/DB host; Upstash indirectly through request limit key only | Indefinite | No expiry; code validated only at signup |
| Referral count/position/timestamps | Derived server-side | Founding ranking/rewards | Count/timestamps in PostgreSQL; position computed | API/browser; DB host | Indefinite | Profiling/ranking without published rules/terms |
| Insider/social/verification fields | Schema/defaults or future operator | Programme state and social-follow claims | PostgreSQL | DB host | Indefinite | No active route to set/correct; purpose not fully implemented |
| IP address | Express request metadata | Rate limit, signup record, request log | PostgreSQL; host logs; Upstash key contains raw IP | DB host, API host/log service, Upstash | No repository retention policy | Personal data collected automatically; no clear notice; trust-proxy accuracy depends on topology |
| User agent | Request header | Signup context | PostgreSQL | DB host | Indefinite | Broad device/browser string with no active product use |
| Request ID/method/path/status/duration | Server middleware | Operations/security diagnostics | stdout/platform logs | API hosting/log provider | Host-defined/unknown | Path may include query strings; IP always logged |
| Error stack/provider error message | Server exceptions/email failure | Debug/operations | stdout/platform logs | API hosting/log provider | Host-defined/unknown | Could contain operational details; response remains generic |
| CSRF token | API-generated | Protect unsafe requests | Readable session cookie and JS memory | Browser/API | Session cookie, no explicit expiry | Essential security token; no user identity |
| Intro-seen flag | Browser automatic | Shorten repeat loader | `sessionStorage` | Nobody | Browser session/user clears | Functional, non-identifying |
| Referral flag/code | Referral link | Persist attribution to form | `localStorage` | API on signup | Removed on success; otherwise indefinite until clear/overwrite | No expiry and no UI clear control |
| Confirmation query data | API result/form | Render `/confirmed` | URL/browser history; potentially Vercel/CDN logs | Frontend host; browser; copied/shared links | Browser/host-defined | First name, role, position and referral data should not be URL state |
| Aggregate Insider count | Derived DB query | Founding scarcity display | 10-second process cache/CDN cache | Public internet | Ephemeral | Not personal alone; may expose exact small cohort size |
| Tracked legacy user records | Historical local file | No active purpose | Git checkout and history | Anyone with repository access | Indefinite Git history | Potential real identities and password-derived material |

### Data minimisation observations

- Phone number is mandatory but no active code sends SMS, calls the lead, or otherwise uses it.
- User agent and IP are stored indefinitely in the lead row in addition to infrastructure logs.
- Email is duplicated as `email` and `emailNormalized` with identical lowercase values for current signups.
- The API returns substantially more fields than the confirmation UI needs.

---

## 8. Waitlist / Insider Programme audit

### 8.1 Exact input and validation

| Field | Browser checks | Server checks | Storage |
|---|---|---|---|
| `firstName` | Trimmed length ≥2 | string, 2–80, trimmed | first name + combined `name` |
| `lastName` | Trimmed length ≥2 | string, 2–80, trimmed | last name + combined `name` |
| `email` | Basic regex | `IsEmail`, max 320, lowercase/trim | `email` + `emailNormalized`, both unique |
| `phoneNumber` | length and phone regex on blur/submit | string 7–32; service regex allows digits/spaces/`()+.-` | phone number |
| `userType` | custom listbox | exactly `CLIENT` or `ARTIST` | user type + derived interest |
| `referredBy` | read from local storage, not user-editable | optional string max 40, uppercase; must exist; self-referral blocked | referred-by code |

Global validation uses `whitelist: true`, `forbidNonWhitelisted: true`, and transforms inputs. SQL operations use Prisma or tagged parameterized raw SQL; no SQL injection path was found.

### 8.2 Duplicate handling

Uniqueness is concurrency-safe: normalized email has a unique constraint; the transaction winner creates/credits once; a losing concurrent request catches Prisma P2002 and returns the winner as a duplicate. Referral increments use a parameterized atomic SQL update.

**Security defect:** duplicate handling is too informative. Any unauthenticated caller who submits a known email and otherwise valid arbitrary details receives the existing row’s name, email, phone, role, code/link, referral relationship/count, social flags, status, position, and timestamps. The caller does not need access to the mailbox or the original phone/name.

### 8.3 Metadata, referral, and analytics

- IP and user agent are captured from Express and stored.
- Source is fixed to `INSIDER_PROGRAMME`.
- Referral codes are generated from a sanitized uppercase first-name prefix plus four base-36 characters from `Math.random`; after eight collisions, a timestamp suffix is used.
- Rank is computed on `(referralCount DESC, createdAt ASC, id ASC)` and is not stored.
- No UTM parameters, referring URL, marketing campaign fields, analytics IDs, or ad identifiers are collected.
- No analytics event is sent. `vendr:insider-signup` is only an in-page custom browser event to refresh the visible count.

### 8.4 Email and consent

- A new signup triggers one welcome email with greeting, referral code/link, and social links.
- Duplicate signups do not send an email.
- The form says details are used for “prelaunch access, product updates, and referral tracking.”
- There is no consent checkbox, separate direct-marketing choice, consent timestamp/version/source, double opt-in, email verification, unsubscribe link, suppression list, or unsubscribe endpoint.
- Joining therefore appears to bundle product-update/direct-marketing intent with waitlist access. Whether this is a lawful basis is for counsel; technically, proof and withdrawal mechanisms are missing.

### 8.5 Abuse controls

| Control | Status |
|---|---|
| IP rate limit | Implemented: 5 requests / 60 seconds |
| Shared/distributed enforcement | Upstash in configured production; mandatory envs at startup |
| Runtime Redis failure | Falls back to per-process memory, weakening multi-replica enforcement |
| CSRF | Implemented for all unsafe methods |
| CAPTCHA/bot detection | Missing |
| Email verification/double opt-in | Missing |
| Phone verification | Missing |
| Disposable email controls | Missing |
| Per-email cooldown | Unique row prevents growth but duplicate response remains exploitable |
| Referral-fraud controls | Self-referral by same email only; no device/household/fraud analysis |

### 8.6 Copy and legal links at collection

Present:

- purpose sentence mentioning access, product updates, referral tracking, and POPIA;
- link to `/privacy`;
- social-follow suggestion;
- “Join early access” button.

Missing:

- valid production privacy notice (linked page is placeholder);
- Terms link;
- explicit marketing consent/choice;
- unsubscribe/withdrawal explanation;
- retention period;
- Information Officer/privacy contact;
- age restriction;
- founding-benefit/referral terms.

---

## 9. Cookies, browser storage, tracking, and analytics

### 9.1 Implemented storage

| Mechanism | Name | Purpose | Duration | Consent gate |
|---|---|---|---|---|
| Cookie | default `vendrman_csrf`, configurable API-side | Double-submit CSRF token | Session; no `maxAge`/`expires` | None; requested immediately before write |
| `localStorage` | `vendr_ref` | Persist referral code from invite route until signup | No expiry; deleted on successful signup | None |
| `sessionStorage` | `vendr:intro-seen` | Show a shorter repeat loader | Browser tab/session | None |

CSRF cookie options: `SameSite=Lax` by default, `Secure` by default in production, path `/`, readable by JavaScript (`HttpOnly=false`, required for double-submit), optional configured domain.

### 9.2 Trackers searched and not found

No implementation or package was found for Google Analytics/GA4, Google Tag Manager, Meta/Facebook Pixel, TikTok Pixel, Hotjar, Microsoft Clarity, PostHog, Mixpanel, Plausible, Segment, Sentry, Vercel Analytics, ad SDKs, fingerprinting, or tracking pixels. Social links do not load social scripts or embeds. No cookie-consent component exists.

Vercel/Railway/Supabase may generate provider-level operational telemetry outside the application, but the repository neither configures nor describes it; that must be confirmed in provider dashboards/contracts.

### 9.3 Does Vendr currently require a cookie banner?

**Based only on implemented client storage: probably not a non-essential-cookie opt-in banner.** The only cookie is an essential anti-CSRF session token, and the two Web Storage values are narrowly functional (referral attribution and display preference), not advertising/behavioural analytics. There is nothing non-essential to block pending consent.

This is not a legal conclusion. The production privacy/cookie notice should still disclose these mechanisms, explain referral attribution, and confirm whether the hosting layer adds analytics/cookies. A banner becomes necessary if non-essential analytics/advertising technology is added or if counsel classifies the referral storage differently.

---

## 10. Third-party processors

| Service | Purpose | Data shared | Integration/evidence | Environment variables | Status |
|---|---|---|---|---|---|
| PostgreSQL host (provider unknown) | Persistent lead database | All `PrelaunchLead` data | Prisma schema/service | `DATABASE_URL`, `DIRECT_URL` | Active; production provider not evidenced |
| Resend | Welcome email delivery | Recipient email, first name, referral code, invite link, email content | `mailer.service.ts` | `RESEND_API_KEY`, `EMAIL_FROM` | Active/required in production |
| Upstash Redis | Distributed rate limiting | Key containing raw requester IP, count, TTL, key prefix | `rate-limit.service.ts` | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, optional `RATE_LIMIT_KEY_PREFIX` | Active/required in production |
| Vercel | Frontend build/hosting linkage | HTTP requests, IP/headers/logs as defined by Vercel; confirmation query parameters may reach logs | `vercel.json`, `.vercel/project.json` linkage | Web build variables | Configured; live deployment not verified |
| API host (unknown) | Nest API execution/logging | Request IP, path, IDs, errors, signup traffic | No provider manifest | API env set | Required but unidentified |
| Database/API host logging | Operational logs | Request IP, full path, status, duration, request ID; error stacks | `main.ts`, exception filter | Host-defined | Active when API runs |
| Instagram, TikTok | External social destinations | Browser request on click; normal destination metadata | landing/welcome links | None | Links only, no embedded SDK |

Not active: Supabase, Railway SDK/config, AWS, Cloudflare, Cloudinary, Stripe, PayFast, Paystack, Peach, Ozow, Yoco, Adyen, Twilio, WhatsApp, SendGrid, Postmark, Sentry, analytics platforms.

`Railway` is named in the audit request, but no Railway manifest or current source reference is present. Do not assume Railway hosts the API/database.

---

## 11. Authentication and authorization

### 11.1 Current state

Authentication is **not implemented in the active application**:

- no `User` model;
- no signup/login/logout/password reset/email verification endpoints;
- no password hashes in the active schema;
- no auth cookie, JWT, refresh token, OAuth, MFA, session expiry, lockout, or brute-force login control;
- no active roles/permissions/guards/admin endpoints;
- all active APIs are intentionally public.

`GET /api/auth/csrf` is not authentication; it is a public anti-CSRF token minting endpoint preserved for the public form.

### 11.2 Archived state

The archived marketplace had:

- signup/login/logout;
- password change/reset and email verification/resend;
- Google OAuth;
- MFA setup/enable/disable/backup-code regeneration;
- `/auth/me`;
- account lockout and auth rate limits;
- auth audit events;
- client, artist, agency, admin roles;
- user self-deletion and profile updates;
- controller guards/ownership logic.

`docs/ARCHIVE.md:19–44` specifically preserves timing-safe login/decoy hash comparison, HMAC-signed OAuth state, CSRF, WebSocket-room derivation, and characterization tests as possible future source material. None of it protects current routes because it is not in the active module graph.

### 11.3 Authorization/IDOR assessment today

Classic account IDOR is not applicable without accounts or object-ID endpoints. The material unauthenticated disclosure is the duplicate-email branch described above. Public statistics and health data are expected public. The root `Hello World!` endpoint is unnecessary but not sensitive.

---

## 12. Security audit

### 12.1 Positive controls

- Strict global DTO validation, transformation, whitelist, and rejection of extra fields.
- Prisma queries and tagged parameterized raw SQL; no concatenated SQL found.
- Exact CORS allowlist from `WEB_ORIGIN`; credentials enabled.
- CSRF enforcement on every unsafe method, constant-time token comparison.
- Secure-in-production, SameSite CSRF cookie.
- API headers: no `X-Powered-By`, nosniff, DENY framing, no-referrer, restrictive permissions, API CSP `default-src 'none'`, production HSTS.
- Web headers: HSTS, DENY framing, nosniff, strict-origin-when-cross-origin, permissions policy, report-only CSP.
- Generic 500 responses and mapped Prisma errors; stack traces stay in logs.
- Request IDs and structured request timing.
- Startup environment validation, including mandatory production email and Upstash credentials.
- PostgreSQL connection retry with jitter and graceful disconnect.
- Atomic/idempotent referral crediting under concurrent duplicate submissions.
- HTML escaping in email templates.
- No active uploads, redirects based on arbitrary user URLs, webhook, SSRF-fetch, dynamic HTML injection, or payment endpoints.
- Registry audit reported no known vulnerabilities.

### 12.2 Findings by priority

#### P0 — launch blockers / critical

**P0-1: Public PII collection is linked to a deliberately non-binding placeholder privacy page.**  
File: `apps/web/src/app/(landing)/privacy/page.tsx`  
Lines/function: 9–57, 183–203  
Evidence: every section is pending; the public banner says not approved and not binding.  
Impact: no usable collection notice, identity/contact, retention, rights, processor, or cross-border disclosure while name/email/phone/IP/user-agent are collected.

**P0-2: Public commercial claims describe nonexistent transaction safeguards.**  
Files: `VendrPromise.tsx:85–143`; `VendrTicker.tsx:1–10`; `VendrFounding.tsx:91–97`  
Evidence: “payment is protected,” “full refund,” “Vendr-backed delivery guarantee,” “paid within 48 hours,” “escrow—handled,” “real contracts,” “reduced commission,” and permanent founding status are displayed, while the active API/schema has no auth, booking, contract, payment, escrow, refund, payout, or terms implementation.  
Impact: consumer-protection, advertising, expectations, and future contractual exposure.

#### P1 — high priority

**P1-1: Unauthenticated duplicate-email PII disclosure/enumeration.**  
Files: `prelaunch.service.ts:64–70, 170–175, 260–298`; `prelaunch.controller.ts:17–32`  
Evidence: a normalized email match returns the entire existing record with `duplicate: true` and HTTP 201.  
Impact: anyone knowing/guessing an email can retrieve phone, name, role and programme/referral metadata. Five attempts/minute/IP slows but does not prevent distributed abuse.

**P1-2: No data-subject rights or direct-marketing withdrawal implementation.**  
Evidence: only active API write is create; no update/delete/export/unsubscribe route; checklist line 69 confirms manual deletion.  
Impact: access, correction, deletion, objection and unsubscribe requests cannot be fulfilled through a defined product workflow.

**P1-3: Potential personal/authentication data tracked in `apps/api/data/users.json`.**  
Evidence: two unreferenced records contain identity/contact fields and password hash/salt fields; not all addresses use obvious reserved test domains.  
Impact: unnecessary repository/history distribution of possible personal and password-derived data. Values must be validated privately before remediation.

**P1-4: Destructive marketplace/auth migration has unresolved production state and rollback dependency.**  
File: `20260715120000_drop_marketplace_and_auth_tables/migration.sql:1–20, 109–200`  
Evidence: drops all marketplace/auth tables; file says not run at authoring; runbook says backup/sign-off required.  
Impact: deploying without verified backup may permanently remove production data; not deploying may leave historical personal data without active governance.

**P1-5: Mandatory phone/IP/user-agent collection has no retention/deletion/minimisation policy.**  
Evidence: DTO requires phone; controller/service always stores context; schema has no expiry; no cleanup job.  
Impact: breach and privacy impact grows indefinitely.

**P1-6: No CAPTCHA/email verification and fail-open distributed rate limit.**  
Files: `rate-limit.service.ts:21–60`; `prelaunch.service.ts:215–229`  
Evidence: runtime Upstash failure falls back to per-instance memory; only IP limit exists.  
Impact: spam, referral gaming, email abuse, database pollution and sender reputation damage.

#### P2 — medium

**P2-1: Personal/programme data is put into `/confirmed` query parameters.**  
File: `VendrSignup.tsx:229–237`; `confirmed/page.tsx:72–90`  
Impact: first name, role, position, code, invite link and duplicate status may persist in browser history, copied URLs and frontend/CDN logs.

**P2-2: API response over-collects/over-discloses fields.**  
File: `prelaunch.service.ts:260–298`  
Impact: phone, email, social flags and internal status/timestamps are returned though the UI needs only confirmation/referral/rank data.

**P2-3: Welcome email delivery is non-durable fire-and-forget.**  
File: `prelaunch.service.ts:148–165`  
Impact: process termination loses delivery; no retry queue or delivery state; UI still says success.

**P2-4: CSP is report-only, permits unsafe inline code, and has no reporting endpoint.**  
File: `apps/web/next.config.ts:13–49`  
Impact: it neither blocks injection nor actually sends violation reports. Other headers mitigate some impact.

**P2-5: Log retention/redaction/monitoring is undefined.**  
Files: `main.ts:53–75`; exception filter lines 30–39; mailer lines 87–94  
Impact: raw IP and full paths are logged; non-production missing-mail config logs recipient email; provider retention and access are unknown.

**P2-6: Proxy trust and same-site cookie deployment assumptions are undocumented.**  
Files: `main.ts:16–51`; `csrf.controller.ts:19–38`  
Impact: wrong proxy hop configuration can affect recorded/rate-limited IP; cross-site web/API hosting may prevent a Lax cookie on POST.

**P2-7: Referral codes are low-entropy and expose a name prefix.**  
File: `prelaunch.service.ts:232–251`  
Impact: enumeration/gaming is easier and the shared identifier embeds first-name-derived information. No direct lookup endpoint exists today, limiting current severity.

**P2-8: Operational resilience is thin.**  
Evidence: no error monitor, metrics, alerting, backup configuration, tested restore, durable jobs, alternate capture channel, or API host manifest.  
Impact: failures may be silent and recovery/manual lead operations are risky.

**P2-9: Form copy bundles product updates into waitlist processing without a consent record.**  
File: `VendrSignup.tsx:370–374`  
Impact: unable to prove choice/version or honour withdrawal at scale.

#### P3 — hardening

- `GET /api/` returns scaffold text `Hello World!`; remove or formally document before production.
- `GET /api/auth/csrf` uses an auth-looking path even though auth is absent; potentially confusing to operators/scanners.
- Footer and ticker still advertise the passed date `01/07/2026` while countdown code intentionally says a new date is coming; inconsistent/stale public representation (`VendrFooter.tsx:13`, `VendrTicker.tsx:4`, `launch-date.ts:1–7`).
- Footer publicly links a synthetic “Confirmation screen,” exposing an internal preview-like route on production (`VendrFooter.tsx:3–26`).
- Web client hardcodes the default CSRF cookie name while API name is configurable. It still uses the returned JSON token, so writes work, but custom names cause redundant token fetches and configuration drift.
- Stats report exact count with public caching. This is intentional marketing data, but should be a conscious disclosure.

### 12.3 Threat classes checked

| Class | Result |
|---|---|
| Hard-coded production secrets | No tracked active secret detected; ignored local env contains configured secrets but values were not exposed; examples/CI contain development credentials only |
| SQL injection | No active vulnerability found; Prisma/tagged SQL parameterization |
| XSS | No direct active sink found; React escaping and email escaping; web CSP not enforcing |
| CSRF | Protected for unsafe API methods; deployment-origin assumptions must be validated |
| SSRF | No active user-controlled server fetch |
| IDOR/broken auth | No accounts; duplicate-email PII disclosure is the current equivalent |
| Upload attacks | Not applicable; no active endpoint |
| Open redirect | No arbitrary active redirect; referral route always redirects to local `/#join` |
| CORS | Exact allowlist; review production list and proxy topology |
| Security headers | Strong baseline; web CSP report-only/no report receiver |
| Webhooks/replay | Not applicable |
| Supabase/RLS/buckets | Not applicable; no Supabase integration |
| Source maps | No explicit production browser-source-map setting; Next defaults apply; inspect deployed artifact separately |

---

## 13. Privacy and POPIA readiness

| Mechanism | Status | Evidence / gap |
|---|---|---|
| Privacy notice | **Missing in substance** | Route exists, but explicitly placeholder/non-binding |
| Just-in-time collection notice | **Partial** | Short POPIA/purpose sentence and privacy link; linked content invalid |
| Processing purpose | **Partial** | Access, updates, referral tracking named; phone/user-agent purpose unclear |
| Marketing consent | **Missing** | No checkbox, consent record, version, double opt-in |
| Opt-out/unsubscribe | **Missing** | No link, endpoint, preference/suppression model |
| Correction | **Missing** | No update route/UI/process documented |
| Access request | **Missing** | No contact/process/export |
| Deletion | **Missing** | Manual SQL only; no documented verified workflow |
| Account deletion | **Not applicable yet** | No current accounts; lead deletion remains required |
| Data export/portability | **Missing** | None |
| Retention rules | **Missing** | No expiry/job/policy; indefinite by code |
| Consent timestamp/version/source | **Missing** | `createdAt` is signup time, not an explicit consent record |
| Breach handling | **Missing** | No incident/breach runbook found |
| Incident/security logging | **Partial** | HTTP/error logs; no security incident workflow/monitoring |
| Processor inventory/contracts | **Partial technical inventory** | Resend/Upstash/Postgres/Vercel visible; contracts/DPAs unknown |
| Cross-border disclosure | **Missing** | Providers may process outside South Africa; policy says nothing usable |
| Privacy contact | **Missing** | Placeholder only |
| Information Officer | **Missing** | Placeholder only |
| PAIA references/manual | **Missing** | None found |
| Age restriction/children | **Missing** | None found |
| Purpose-limited schema | **Partial** | One model, but phone/IP/UA and unused social fields expand scope |

Technical conclusion: the repository does not yet provide the notices, records, controls, or operational paths needed to support a credible POPIA programme. Counsel should validate lawful bases, direct-marketing rules, cross-border transfers, PAIA obligations, and wording after the technical mechanisms exist.

---

## 14. Legal-page inventory

| Document | Route/source | Linked? | Status |
|---|---|---:|---|
| Privacy Policy | `/privacy`; `apps/web/src/app/(landing)/privacy/page.tsx` | Form, footer, confirmation | **Placeholder, explicitly not production-ready** |
| Terms of Service / Terms & Conditions | None | No | Missing |
| Cookie Policy | None | No | Missing; a section placeholder exists in privacy page |
| Acceptable Use Policy | None | No | Missing/future marketplace |
| Marketplace terms | None | No | Missing |
| Client/buyer terms | None | No | Missing |
| Creative/seller terms | None | No | Missing |
| Agency/dealer terms | None | No | Missing |
| Refund/cancellation policy | None | No | Missing despite full-refund claim |
| Community guidelines | None | No | Missing despite community claim |
| IP/portfolio copyright policy | None | No | Missing despite protected-portfolio-rights claim |
| Prohibited listings/content | None | No | Missing/future marketplace |
| Dispute policy | None | No | Missing despite archived dispute workflow |
| Complaints/support process | None | No | Missing |
| Referral/Founding 100 terms | None | No | Missing despite permanent benefits/ranking claims |

The privacy page displays “Vendr Studios (Pty) Ltd · South Africa” at line 171 while the company-registration details remain placeholder. The legal entity and accuracy of that name cannot be verified from the repository.

---

## 15. Archived marketplace legal architecture

The archived marketplace is a creative-services booking intermediary, not a vehicle marketplace.

| Intended role | Evidence | Assessment |
|---|---|---|
| A. Advertise services/profiles | Archived `Artist`, categories, portfolio images, public artist routes | Yes |
| B. Connect clients and creatives | Conversations, messages, agencies, discovery copy | Yes |
| C. Facilitate offers | No distinct offer/bid model found | No reliable evidence |
| D. Facilitate bookings/transactions | Booking creation/status/start-code/completion/dispute workflows | Yes |
| E. Process payments | Historical payment provider/status/reference fields and current copy | Intended/previously attempted; not active |
| F. Hold funds/escrow | Current copy says escrow/payment protection; archived payout-delay/hold workflow | Intended representation, but no active provider or actual custody proof |
| G. Charge commission | `platformFee`, `artistPayout`, normal 15% and temporary 25% settings, current “reduced commission” claim | Yes, intended |
| H. Listing/subscription fees | No reliable implementation found | Not evidenced |
| I. Act as seller/provider itself | Artists remain distinct users/providers; no evidence Vendr is the creative | Not evidenced |
| J. Allow agencies/business sellers | `AGENCY` role and `Agency` model/routes | Yes, archived |
| K. Allow private individuals | Client and artist individual accounts | Yes, archived |

### Features that materially increase future legal/security exposure

- identity and portfolio verification claims;
- contracts/e-signature and milestone administration;
- payment collection, escrow/custody, payout timing, refunds and chargebacks;
- commission and fee disclosures;
- marketplace consumer/supplier classification;
- cancellations, no-shows, disputes, guarantees and complaints;
- user messaging, file/image content, moderation and reporting;
- public profiles/reviews and defamation/content rights;
- agencies/business onboarding and tax/invoice obligations;
- location/event details and safety/start codes;
- admin overrides and tier/visibility decisions;
- OAuth/MFA/session security and account recovery;
- fraud, sanctions/KYC/AML/payment-provider obligations if money passes through Vendr.

Archived evidence sources: `archive/marketplace-v1` controllers/models; migrations `20260313153000_phase2_full_marketplace_schema` and `20260320120000_add_prelaunch_support_payout_tiers`; `docs/ARCHIVE.md`.

---

## 16. Payments

### Current

No payment SDK, controller, service, webhook, checkout, payment-intent, subscription, refund, payout execution, wallet, bank-detail, or escrow implementation is active. Active package manifests contain no Stripe/PayFast/other payment dependency. The active schema has no payment fields.

### Historical/dead

- The phase-two migration created `PaymentStatus`, booking totals, `platformFee`, `artistPayout`, and a `stripePaymentIntentId` column.
- A later migration added PayFast/payment-provider reference and lifecycle fields.
- `20260501120000_remove_payfast_payment_integration` dropped provider/reference/timestamp fields and the Stripe-named field.
- The later marketplace archive still modelled commission settings, payout states, holds, dispute windows, estimated release, and admin overrides, but no current gateway survives.

### Copy mismatch

The current public site says payments are escrowed/protected, refunds are guaranteed, and creatives are paid within 48 hours. These claims are not qualified as future/aspirational and are unsupported by active code or legal policies. This is a launch blocker even for a waitlist because it shapes the bargain users believe they are joining.

---

## 17. Email and communications

| Channel/use | Provider | Trigger/data | Opt-out | Logging/status |
|---|---|---|---|---|
| Insider welcome | Resend | New signup; email, first name, referral code/link | None | Delivery error message + insider ID logged; no delivery DB state/retry |
| Product/launch updates | No active sender | Purpose stated on form; future implied | None | No consent/suppression model |
| Password reset/verification | Archived | Former auth flow via email | Not active | Archived |
| Support/contact form | None | — | — | Missing |
| SMS | None | Phone collected but unused | — | Missing |
| WhatsApp | None | — | — | Missing |
| Social | Instagram/TikTok links | User clicks link | External platform controls | No embedded SDK |

The welcome email HTML escapes all user/referral values. It contains no postal/privacy identity, unsubscribe link, preference centre, or terms link. Because send is detached with `void ...catch`, it is best-effort rather than a durable transactional workflow.

---

## 18. User-generated content

### Current

Users submit structured lead data only: names, email, phone, user type, and indirectly referral code. There are no descriptions, vehicle listings, photos, videos, messages, reviews, usernames, profile pictures, or logos. Consequently, no current content-storage/moderation/reporting/takedown workflow exists.

### Archived

The former marketplace supported or modelled artist bios, services, specialties, prices, availability, portfolio URLs/images, agency descriptions/logos/websites, messages and file URLs, public reviews/comments, avatars, booking descriptions/notes, notifications, and support threads.

Archived media stored metadata (`url`, storage `key`, MIME type, byte size, visibility, uploader) but repository evidence does not establish a production object-storage provider or robust upload validation/moderation. Before reactivation, Vendr needs ownership licences, prohibited-content rules, file-type/size/scanning controls, moderation, reporting, takedown, retention/deletion, and access control.

---

## 19. Deployment and production operations

### 19.1 Frontend

- Vercel build: `pnpm install`; `pnpm --filter @vendorapp/web build`; output `apps/web/.next` (`vercel.json`).
- The checkout is linked to a Vercel project named `vendorapp-web`; IDs are intentionally omitted.
- Public/canonical domain hardcoded or defaulted in metadata as `https://vendr.studio`.
- `NEXT_PUBLIC_API_BASE_URL` is required at browser runtime/build; local fallback is used only when absent during server build.
- Security headers apply to all routes.

### 19.2 API

- Build: Nest CLI; production start: `node dist/main`.
- Default port 4000; global `/api` prefix.
- No API hosting platform manifest exists. Railway cannot be confirmed.
- `GET /api/health/live` checks only process health; `GET /api/health` runs `SELECT 1` and returns 503 when DB fails.
- Graceful shutdown hooks disconnect Prisma.
- No cron, queue, persistent filesystem dependency, or worker.

### 19.3 Migrations and CI/CD

- Production command is `prisma migrate deploy` via workspace script.
- CI runs weekly dependency management, dependency audit, API/web lint/typecheck/unit/build, and Postgres-backed API E2E.
- The API E2E workflow applies all migrations to an ephemeral PostgreSQL service and writes/deletes test rows there.
- No repository workflow deploys to Vercel/API hosting; deployment activation/approval/rollback is external or manual.
- Web rollback is documented as independent; API/database rollback after destructive migration requires a pre-migration backup.

### 19.4 Backups, monitoring, rollback

- No automated backup policy/configuration or restore test exists in the repo.
- No observability vendor, error monitoring, metrics, alert thresholds, on-call instructions, or log retention policy exists.
- The runbook warns to take a verified backup before the destructive migration, but does not prove one exists.
- There is no alternate waitlist capture path; rollback is the documented recovery.

### 19.5 Environment variable inventory

**Current active API—required always:** `DATABASE_URL`.  
**Current active API—required in production:** `WEB_ORIGIN`, `RESEND_API_KEY`, `EMAIL_FROM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`.  
**Current active API—used/optional or defaulted:** `DIRECT_URL`, `CSRF_COOKIE_NAME`, `CSRF_COOKIE_SAME_SITE`, `CSRF_COOKIE_SECURE`, `CSRF_COOKIE_DOMAIN`, `TRUST_PROXY`, `RATE_LIMIT_KEY_PREFIX`, `PORT`, `NODE_ENV`, `NEXT_PUBLIC_WEB_URL` (fallback only).  
**Current web:** `NEXT_PUBLIC_API_BASE_URL` (production-required by client), `NEXT_PUBLIC_WEB_URL`, `NEXT_PUBLIC_LAUNCH_DATE` (optional), `DEV_PREVIEW_MODE` (exposed through Next config but no active source consumer found).

**Local Docker-only:** `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `REDIS_PORT`.

**Obsolete but still configured in ignored local API env:** `AUTH_TOKEN_SECRET`, `AUTH_TOKEN_EXPIRES_IN_SECONDS`, `AUTH_MAX_FAILED_LOGIN_ATTEMPTS`, `AUTH_LOCKOUT_MINUTES`, `AUTH_MAX_LOGIN_ATTEMPTS_PER_WINDOW`, `AUTH_LOGIN_ATTEMPT_WINDOW_SECONDS`, `AUTH_EXPOSE_RESET_TOKEN`, `REQUIRE_EMAIL_VERIFICATION`, `RESET_TOKEN_PEPPER`, `BACKUP_CODE_PEPPER`, `AUTH_COOKIE_NAME`, `AUTH_COOKIE_SAME_SITE`, `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_DOMAIN`, `API_PUBLIC_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, `GOOGLE_OAUTH_STATE_SECRET`. These are not referenced by active source. Rotate/remove according to provider and deployment policy after confirming no external consumer; never copy their values into tickets/reports.

**Configuration gaps:** `DIRECT_URL` is required by Prisma schema but is not included in `validateEnv` because `env.ts` aliases it to `DATABASE_URL`. `CSRF_COOKIE_*`, `TRUST_PROXY`, and `RATE_LIMIT_KEY_PREFIX` are consumed but not class-validated. The root `.env.example` omits multiple active CSRF/Upstash settings that the API-specific example contains.

---

## 20. API inventory

All routes have the global `/api` prefix. No authentication or role is required.

| Method | Route | Purpose | Input | Output | Personal data | Rate limit | Status |
|---|---|---|---|---|---:|---|
| GET | `/api/` | Scaffold diagnostic | None | Plain `Hello World!` | Request IP in logs | No | Live, unnecessary |
| GET | `/api/health/live` | Process liveness | None | service/ok/timestamp | Request IP in logs | No | Live/public |
| GET | `/api/health` | DB readiness | None | service/DB status/timestamp or 503 | Request IP in logs | No | Live/public |
| GET | `/api/auth/csrf` | Mint CSRF cookie/token | None | token JSON + cookie | Request IP/log; random token | No | Live/public/internal support |
| POST | `/api/prelaunch/insiders` | Create/return Insider lead and credit referral | first/last name, email, phone, user type, optional referral | Full lead/referral/rank representation | Extensive | Yes: 5/min/IP | Live/public write |
| GET | `/api/prelaunch/stats` | Public signup count | None | `insiderCount`, total 100 | Aggregate only; request IP in logs | No; cached 10 sec | Live/public |

No current deprecated/disabled route is registered. Legacy `/prelaunch/leads` and `/prelaunch/referrals/:code` were removed. All archived marketplace routes are unreachable because their modules/files are absent from current source.

---

## 21. Public attack surface

### Expected public pages

- `/` landing + signup form;
- `/confirmed` (requires query data only, not server proof);
- `/insider/[code]` arbitrary referral capture/redirect;
- `/privacy` placeholder;
- `/robots.txt`, `/sitemap.xml`, Next static assets/fonts.

### Expected public APIs

- CSRF token;
- Insider signup;
- aggregate stats;
- liveness/readiness (often public to load balancers, though external exposure can be restricted).

### Unnecessary or concerning exposure

- root Hello World endpoint;
- production footer link to synthetic confirmation preview;
- duplicate-email PII response;
- exact lead count;
- `/confirmed` trusts user-controlled query values and can display fabricated code/position/name (it is presentation-only, but screenshots may be misleading);
- readiness reveals database connected/unreachable state, though no credentials/details.

There are no active admin, login, upload, webhook, debug-console, GraphQL, Swagger, database-browser, or marketplace APIs.

---

## 22. Testing

### 22.1 Test inventory

| Suite | Coverage |
|---|---|
| API unit | One AppController “Hello World” test |
| API E2E health | Liveness and live database readiness |
| API E2E prelaunch | CSRF enforcement, validation, invalid/self referral, duplicate behavior, stats/cache, IP limit, exact-once/concurrent referral crediting and rank movement |
| Web component | Signup validation/keyboard/error/loading/redirect; Founding count states/reload; section indicator; confirmation redirect/render |
| Security-specific | CSRF and rate-limit behaviours inside E2E; no dedicated SAST/DAST/secret scan |
| Auth | None active |
| Marketplace | Archived characterization tests only |

Current test files: one API unit, two API E2E, and four web test files containing 24 component test cases in the inspected working tree.

### 22.2 Execution results

| Check | Result | Notes |
|---|---|---|
| `pnpm audit --audit-level=high` | **PASS** | Completed read-only; no known vulnerabilities found |
| API unit test | **INCONCLUSIVE / timed out** | `pnpm` command produced no result within 120s; direct Jest also failed to complete within 60s |
| Web Vitest | **INCONCLUSIVE / timed out** | Runner started (`v4.1.10`) but did not complete within 60s |
| API/web TypeScript checks | **INCONCLUSIVE / timed out** | Direct no-emit checks were launched with tests and did not complete before shared 60s timeout |
| API E2E | **NOT RUN** | Deliberately excluded: it connects to PostgreSQL, runs migrations, and calls `deleteMany`; current local env provenance was not assumed safe |
| Lint | **NOT RUN** | API lint script includes `--fix`, which violates read-only scope; web lint was not isolated after runners hung |
| Build | **NOT RUN** | Writes `.next`/`dist`; excluded by read-only scope |

The timeouts are a test-environment/runner finding, not proof that assertions fail. CI configuration claims these checks run on PRs/main, but no live GitHub check status was queried.

---

## 23. Dependencies

### Important current runtime dependencies

- Web: Next `16.2.12`, React/React DOM `19.2.4`, Lucide React `^0.562.0`, Material Symbols `^0.40.2`.
- API: Nest `^11.0.1`, Prisma `^6.12.0`, Upstash Redis `^1.35.6`, Resend `^6.9.3`, class-validator `^0.14.2`, class-transformer `^0.5.1`, RxJS `^7.8.1`.
- Tooling: TypeScript 5.x, pnpm 11, Turbo 2, Jest 30, Vitest 4, ESLint 9, Tailwind 4.

### Review result

- Registry audit: no known vulnerabilities.
- The lockfile uses workspace overrides for `ws`, `esbuild`, `postcss`, `fast-uri`, `brace-expansion`, and `sharp`, with comments explaining security advisories and compatibility trade-offs.
- The brace-expansion override is a maintenance backport that the repository comments expect some audit tooling may still flag; the actual audit did not flag it on this date.
- Active dependency set is small after archive cleanup. `@vendorapp/shared` and the mobile workspace are operational placeholders; Tailwind config/packages coexist with substantial global/inline CSS.
- No active auth, Socket.IO, OAuth, OTP, or payment libraries remain in current manifests.

Version freshness beyond known vulnerabilities was not judged from repository data alone; “latest” versions are time-sensitive and were not required to establish current production risk.

---

## 24. Git and code cleanliness

### 24.1 State

- Branch: `chore/ui-driven-cleanup`, tracking `origin/chore/ui-driven-cleanup`, ahead by four commits.
- HEAD: `d8c6304` (`chore: pin brace-expansion CVE backport, drop stray duplicate workspace file, expand runbook`).
- Existing user changes were present before the report: modified web CSS/components/tests/config, deleted `VendrFoundingGrid.tsx`, new `VendrFoundingBar.tsx`, modified ignored Turbo logs that are tracked, and an untracked WebM.
- During the audit, `apps/web/src/app/(landing)/confirmed/page.tsx` also became dirty through a concurrent worktree update. Its diff only replaces font-family aliases with explicit configured font variables; it does not change the audited data flow or findings. The audit did not write or revert it.
- This audit did not alter those files.

### 24.2 Recent direction

Recent commits harden dependencies/runtime, fix fake founding-seat totals, split health checks, cache public stats, improve motion, and perform the prelaunch reset/archive. The current branch has materially changed since its remote tracking point.

### 24.3 Cleanliness findings

- `apps/api/data/users.json` is dead, credential-shaped tracked data.
- `AppController`/test retain scaffold “Hello World.”
- Footer exposes a confirmation preview link.
- Two old HTML audits and a WebM design artifact sit at repository root; not runtime, but add noise/possible information staleness.
- No active `TODO`, `FIXME`, `HACK`, `debugger`, or browser `console.*` markers were found in the searched active source.
- Marketplace code is cleanly removed from current source but historical migrations remain necessarily verbose.
- Archived scope is explicitly documented and recoverable by Git tag.
- Stale copy still says launch date 01/07/2026 despite TBA logic.

---

## 25. What Vendr can know about a person today

### Directly provided

- first name;
- last name and combined full name;
- email address;
- phone number;
- whether they identify as a client or creative;
- whether they used someone’s referral code.

### Automatically collected

- IP address at signup and on every logged API request;
- browser/device user-agent string at signup;
- request time, endpoint/path, method, response status, latency and request ID;
- signup/update timestamps;
- browser functional state indicating an invite code and whether the intro was seen;
- confirmation URL data in browser history and potentially hosting logs.

### Derived

- normalized email;
- interest category;
- unique referral code derived partly from first name;
- referral count and attribution timestamp;
- live founding-list position based on referrals and signup order;
- duplicate/existing-lead status;
- programme status/default social-follow flags.

### Third-party data

- Resend may provide delivery/provider metadata outside the repository, but no application code stores it.
- Hosting/database/Upstash providers may hold operational metadata governed by their platforms.
- No social profile data, OAuth data, ad data, analytics profile, payment data, credit data, government ID, address, precise geolocation, VIN, vehicle registration, or uploaded media is currently collected.

---

## 26. Current data-flow diagram

```text
Unauthenticated Browser
  |
  | GET /, /privacy, /confirmed, /insider/:code
  v
Next.js frontend (Vercel-configured)
  |   |-- sessionStorage: vendr:intro-seen
  |   `-- localStorage: vendr_ref (until successful signup)
  |
  | GET /api/prelaunch/stats
  | GET /api/auth/csrf  <-------------------------.
  |   `-- Set-Cookie: readable essential CSRF token |
  | POST /api/prelaunch/insiders                    |
  |   JSON + cookie + X-CSRF-Token -----------------'
  v
NestJS API (host not identified)
  |-- CORS allowlist / security headers / request+IP logs
  |-- DTO + phone/referral validation / CSRF
  |
  +--> Upstash Redis
  |      `-- rate-limit key includes requester IP; count + TTL
  |
  +--> PostgreSQL (provider not identified)
  |      `-- PrelaunchLead: identity, contact, referral, IP/UA, timestamps
  |
  `--> Resend (new leads only, best effort)
         `-- email + first name + referral code/link + message

API response --> Browser
  `-- /confirmed?code=...&link=...&name=...&num=...&role=...&dup=...
      `-- browser history / potentially frontend hosting request logs
```

---

## 27. Launch-readiness checklist

| Category | Item | Status |
|---|---|---:|
| Security | Input validation, parameterized DB access, baseline headers | ✅ READY |
| Security | Prevent duplicate-email PII disclosure | ❌ NOT READY |
| Security | Bot/referral/email-abuse controls beyond IP limit | ⚠️ PARTIAL |
| Security | Enforcing CSP and security monitoring | ⚠️ PARTIAL |
| Privacy | Production privacy notice and collection transparency | ❌ NOT READY |
| Privacy | Consent/marketing choice and withdrawal | ❌ NOT READY |
| Privacy | Access/correction/deletion/export workflows | ❌ NOT READY |
| Privacy | Retention/minimisation and log policy | ❌ NOT READY |
| Legal documentation | Terms, referral/founding rules, accurate claims | ❌ NOT READY |
| Database | Minimal active schema and unique constraints | ✅ READY |
| Database | Production migration/backup/restore verification | ❌ NOT READY |
| Database | Remove/verify tracked legacy user data | ❌ NOT READY |
| Backend | Health, validation, error handling, graceful shutdown | ✅ READY |
| Backend | Durable email/retry and resilient rate limiting | ⚠️ PARTIAL |
| Frontend | Core landing/signup/referral journey implemented | ⚠️ PARTIAL |
| Frontend | Accurate launch date and non-misleading copy | ❌ NOT READY |
| Auth | Current waitlist needs no accounts | ➖ NOT APPLICABLE |
| Auth | Future marketplace auth | ❌ NOT READY / ARCHIVED |
| Email | Welcome template/provider integration | ⚠️ PARTIAL |
| Email | Unsubscribe/preferences/delivery tracking | ❌ NOT READY |
| Analytics | No non-essential tracker deployed | ✅ READY |
| Analytics | Consent platform | ➖ NOT APPLICABLE until trackers added |
| Observability | Request logs and health endpoints | ⚠️ PARTIAL |
| Observability | Error/metric alerts and retention/redaction | ❌ NOT READY |
| Backups | Automated backup and tested restore | ❌ NOT READY |
| Deployment | Vercel web configuration | ⚠️ PARTIAL |
| Deployment | Identified/documented API/database production topology | ❌ NOT READY |
| CI/CD | CI checks and ephemeral-DB E2E | ✅ READY (configuration) |
| Testing | Tests complete reliably in inspected environment | ⚠️ PARTIAL |
| User support | Contact/complaints/privacy-rights channel | ❌ NOT READY |
| Abuse prevention | CSRF + IP limit | ⚠️ PARTIAL |
| Marketplace | Booking/payment/content/legal systems | ➖ NOT APPLICABLE to waitlist; ❌ before marketplace |

---

## 28. Top 20 risks

1. **Placeholder/non-binding privacy policy while collecting PII** — legal/privacy launch blocker.
2. **Unsupported escrow/refund/payment/payout/guarantee claims** — consumer and reputational exposure.
3. **Unauthenticated duplicate-email full-profile disclosure** — immediate personal-data breach risk.
4. **No deletion/access/correction/export/objection process** — data-subject requests cannot be reliably fulfilled.
5. **No explicit direct-marketing consent or unsubscribe/suppression system** — marketing compliance and sender reputation risk.
6. **Unknown destructive-migration production state and no evidenced backup** — data-loss or unmanaged historical-data risk.
7. **Potential personal/password-derived records tracked in Git** — unnecessary credential/PII distribution.
8. **Indefinite retention of names, phone, email, IP and user agent** — growing breach/privacy impact.
9. **Confirmation data in URLs/history/logs** — avoidable disclosure of personal/programme data.
10. **Phone number mandatory without evidenced current use** — data-minimisation failure.
11. **No CAPTCHA/email verification; only five/IP/minute** — spam, list poisoning and referral fraud.
12. **Runtime Redis failure falls back to per-instance memory** — distributed abuse protection weakens during outages.
13. **No production topology/provider/DPA/cross-border inventory in repo** — ownership and processor obligations unclear.
14. **No automated backup/restore evidence** — lead loss and destructive migration recovery uncertainty.
15. **No error monitoring/alerts/metrics** — outages, email failure and abuse may go unnoticed.
16. **Best-effort non-durable welcome email** — messages silently lost during process failure.
17. **CSP is report-only with no report receiver and unsafe-inline** — incomplete XSS defence/visibility.
18. **Stale passed launch date remains in ticker/footer** — credibility and misleading-information risk.
19. **Founding 100/permanent/reduced-commission claims lack published rules** — disputes over eligibility/benefits.
20. **Test runners timed out locally and destructive E2E was not safe to run** — current checkout verification remains incomplete.

---

## 29. Required actions

No changes were implemented. Difficulty estimates are approximate.

### A. Must fix before public launch

1. **Publish counsel-approved privacy/collection notice.** Why: current page is explicitly non-binding. Affected: privacy route, signup form/footer, processing inventory. Solution: approved identity/contact, purposes/bases, mandatory/optional fields, processors/cross-border, retention, rights, complaints, cookies/storage, security, effective/version date. **MEDIUM**.
2. **Correct/qualify unsupported marketplace/payment promises.** Why: active product cannot provide escrow, refunds, payout deadlines, delivery guarantees, contracts or verification. Affected: `VendrPromise`, `VendrTicker`, `VendrFounding`, metadata/footer. Solution: remove or clearly label future aspirations until provider/legal/operational capability exists. **SMALL–MEDIUM**.
3. **Stop duplicate-email PII disclosure.** Why: public enumeration/breach. Affected: `PrelaunchService`, response types/UI/tests. Solution: return a generic minimal success response; send sensitive code/link only to the verified email, or require possession proof. **MEDIUM**.
4. **Implement privacy-rights intake and verified deletion/correction/access process.** Why: no operational path. Affected: API/data/admin/support/privacy docs. At minimum establish authenticated/manual SOP with identity verification, audit, response ownership and database queries; ideally self-service/tokenized flows. **MEDIUM–LARGE**.
5. **Define marketing choice and unsubscribe.** Why: “product updates” is bundled. Affected: form/schema/email/provider. Add separate optional consent, timestamp/version/source and suppression/unsubscribe mechanism; distinguish service/waitlist email. **MEDIUM**.
6. **Decide and enforce retention/minimisation.** Why: indefinite PII. Affected: schema, signup, cleanup job/SOP, logs/privacy text. Decide whether phone and UA are needed; define lead/IP/log deletion windows. **MEDIUM**.
7. **Privately verify and remediate `data/users.json`.** Why: possible real identity/password-derived data in Git. Affected: file and history/access. Confirm provenance without circulating values; rotate any related credentials, remove under reviewed history procedure if real, document incident assessment. **MEDIUM–LARGE**.
8. **Verify production database migration and backup state before deployment.** Why: destructive table drops. Affected: migrations/runbook/provider. Inventory tables/data, obtain sign-off, take and restore-test backup, approve retention/deletion, document rollback. **MEDIUM**.
9. **Publish terms for waitlist/referrals/founding benefits or remove promises.** Why: permanent status, movement, commission and rewards lack rules. Affected: landing/confirmation/email/legal routes. **MEDIUM**.
10. **Identify production vendors/topology and execute processor governance.** Why: API/DB host unknown, DPA/cross-border/log policies unknown. Affected: deployment documentation/privacy policy/contracts. **MEDIUM**.

### B. Should fix before public launch

1. Move confirmation state out of query strings into short-lived opaque server state or minimal session storage; never include name/role/position in URL. **MEDIUM**.
2. Minimise API response fields to code/link/position/duplicate-safe state. **SMALL**.
3. Add CAPTCHA/bot control, verified-email confirmation, per-email/device/provider throttles, and referral-fraud rules. **MEDIUM**.
4. Decide fail-open/fail-closed rate-limit behaviour and alert on Upstash fallback. **SMALL–MEDIUM**.
5. Make welcome email durable with queue/outbox/retry/idempotency and delivery state. **MEDIUM**.
6. Establish log redaction, access, retention, alerting and incident runbook; avoid recipient email in logs. **MEDIUM**.
7. Validate `TRUST_PROXY`, exact web/API origins, CSRF cookie domain/SameSite/Secure in the real topology. **SMALL**.
8. Add error monitoring/metrics for signup rate/errors, DB readiness, Redis fallback, email failures and abuse. **MEDIUM**.
9. Make web CSP enforcing after QA; use a reporting endpoint and reduce unsafe inline use over time. **MEDIUM–LARGE**.
10. Fix stale 1 July 2026 copy and remove public synthetic confirmation preview. **SMALL**.
11. Remove/document scaffold root endpoint and align CSRF naming/config across client/server. **SMALL**.
12. Make all read-only test/type checks complete reliably; keep E2E isolated to explicit test DB. **MEDIUM**.

### C. Can fix shortly after launch

1. Add admin lead search/export/update/delete with strict access/audit controls, or a safe operational tool. **LARGE**.
2. Add a documented alternate capture/failure mode and reconciliation process. **MEDIUM**.
3. Add aggregate dashboards without exposing or duplicating raw PII. **MEDIUM**.
4. Add referral-code expiry/rotation and opaque random codes. **SMALL–MEDIUM**.
5. Remove redundant `emailNormalized` or document its purpose and migration constraints. **SMALL–MEDIUM**.
6. Consolidate env examples and purge obsolete local variables after rotations. **SMALL**.
7. Clean root audit/design artifacts and tracked Turbo logs under an intentional repo-hygiene change. **SMALL**.

### D. Future marketplace requirements

1. Re-review/rebuild auth instead of blindly restoring archived code; add session/key rotation, verified ownership, MFA policy, account lifecycle and comprehensive authorization tests. **LARGE**.
2. Define Vendr’s legal role, supplier/client eligibility, geography, age, fees, tax/invoicing and consumer obligations. **LARGE**.
3. Select a payment provider and legally validate custody/escrow language; implement signed webhooks, idempotency, reconciliation, refunds, disputes, chargebacks, payout/KYC and ledgering. **LARGE**.
4. Publish marketplace/client/creative/agency/payment/refund/cancellation/dispute/acceptable-use/content/IP terms. **LARGE**.
5. Implement secure media upload with private-by-default storage, type/size/signature validation, malware scanning, authorization and deletion. **LARGE**.
6. Add moderation, reporting, takedown, review integrity, abuse/safety response and audit trails. **LARGE**.
7. Rebuild booking state machine with ownership/role checks and concurrency/idempotency tests. **LARGE**.
8. Secure real-time messaging and attachments; retention/export/block/report controls. **LARGE**.
9. Establish verification criteria and appeals before claiming “verified.” **MEDIUM–LARGE**.
10. Build financial/operational observability, backup, disaster recovery and incident response before handling transactions. **LARGE**.

---

## 30. Questions for the founder

These cannot be answered reliably from the repository:

1. What exact legal entity owns/operates Vendr, and is “Vendr Studios (Pty) Ltd” registered and accurate?
2. Who is the Information Officer/privacy contact, and what are the official physical/email contact details?
3. Will launch be limited to South Africa? Are any users/providers outside South Africa allowed?
4. What age minimum applies to clients and creatives?
5. Is the current public site already receiving real traffic and real Insider records?
6. Which host runs the API, and which provider/region hosts PostgreSQL?
7. Is Vercel currently the production frontend, and what exact web/API domain topology is used?
8. Are Resend, Upstash, Vercel, the API host and DB host covered by DPAs and approved cross-border transfer arrangements?
9. What are provider log-retention settings and who can access logs/databases?
10. Has the destructive marketplace/auth migration run in production? If yes, when and after what backup/approval? If no, what historical data remains?
11. Are the two records in `apps/api/data/users.json` real people, historical users, or synthetic fixtures? Were their passwords ever usable?
12. How long should waitlist identity/contact/IP/user-agent/referral records be kept, including people who never launch?
13. Why is phone number mandatory today, and will Vendr call/SMS/WhatsApp leads?
14. Is joining intended to opt a person into direct marketing, or only operational waitlist messages?
15. What email frequency/content is planned, and which unsubscribe/suppression process will be used?
16. What exactly does “verified” mean, who performs it, and is it currently being performed?
17. What contractual benefits are guaranteed to the first 100, how is position determined, and can terms change?
18. Is referral ranking a contest/reward scheme, and what fraud/disqualification/expiry rules apply?
19. Should clients, individual creatives and agencies all be allowed at marketplace launch?
20. Does Vendr merely advertise/connect, or become a party/intermediary to bookings and contracts?
21. Will Vendr collect client money, hold/escrow funds, direct payouts, or merely redirect to a payment provider?
22. Who legally supplies the creative service and bears cancellation/no-show/refund/delivery obligations?
23. Will Vendr charge commission, onboarding fees, listing fees or subscriptions? What rates and tax treatment apply?
24. Is the claimed 48-hour payout operationally and financially guaranteed?
25. What payment provider is intended now that PayFast fields were removed?
26. What support, complaint, dispute and emergency/safety channels will exist?
27. What backup frequency, retention, encryption, restore objective and incident-response ownership are required?
28. Are there current production monitoring/backup/deployment controls outside the repo that should be added to this audit?
29. Should exact signup totals be public, and is “Founding 100” still commercially approved?
30. What is the new launch date, and who owns public-copy/legal consistency approval?

---

# Executive handoff for ChatGPT

## 1. Current Vendr product

Vendr Studios is currently a prelaunch landing site and referral-based Insider waitlist for a planned South African marketplace connecting clients with photographers/videographers. It is not a vehicle/dealership product and has no active marketplace transactions. Live routes are `/`, `/confirmed`, `/insider/[code]`, and `/privacy`. The only active user action is submitting first name, last name, email, phone, role (`CLIENT`/`ARTIST`), and optionally a referral code. The user gets a founding rank, referral code/link, confirmation page and welcome email.

The public copy nevertheless promises a future marketplace with verified portfolios, real contracts, protected/escrowed payments, full refunds, a Vendr delivery guarantee, 48-hour creative payouts, and permanent/reduced-commission Founding 100 benefits. None of these transaction/legal capabilities is active.

## 2. Current stack

pnpm/Turborepo TypeScript monorepo, Node >=20. Web: Next.js App Router 16.2.12, React 19.2.4, global CSS/inline styles/Tailwind tooling, native fetch, custom animation/WebGL, Vitest/Testing Library. API: NestJS 11/Express, Prisma 6.12/PostgreSQL, class-validator/transformer, custom CSRF, custom Upstash rate limiter, Resend email, Jest/Supertest. No auth/payment/upload/analytics/error-monitoring library is active.

## 3. Deployment

Web has Vercel config and local linkage to project `vendorapp-web`, with `vendr.studio` as metadata/canonical default. API host is not identified; no Railway manifest exists. PostgreSQL production provider/region is unknown. Upstash and Resend are active services. Local Docker provides PostgreSQL 16 and Redis 7 only. CI audits, lints, typechecks, tests and builds; API E2E uses ephemeral Postgres. No deploy workflow, backup configuration, monitoring or alerting is in repo.

## 4. Database

One active model: `PrelaunchLead`. It stores ID, email and normalized email, full/first/last names, phone, user type, referral code/referred-by/count/credited time, social-follow booleans, Insider status, verification fields, interest/source, IP, user agent, and create/update timestamps. No relations. No retention/deletion job or endpoint, so data persists indefinitely absent manual SQL.

Historical migrations created and later drop users/auth, artists, agencies, categories, bookings, reviews, conversations/messages, notifications, password resets, media metadata, audit/history/settings/support/tier/payout data. The destructive 15 July migration preserves only `prelaunch_leads`; actual production migration state is unknown. A tracked dead `apps/api/data/users.json` contains two credential-shaped user records and may contain real PII/password-derived material.

## 5. Active user flows

Landing fetches public stats. Referral route saves uppercase code in local storage and redirects to the form. Form obtains a CSRF cookie/token, posts lead data, and API validates/rate-limits/referral-checks. New lead is transactionally stored; referral is atomically credited; live rank is computed. Resend welcome is started best-effort. Browser clears referral storage and navigates to a confirmation URL containing name, role, code/link, rank and duplicate flag.

## 6. Data collected

Direct: name, email, phone, client/creative choice, referral relationship. Automatic: IP, user agent, request path/method/status/timing/request ID, timestamps, browser storage. Derived: normalized email, interest, referral code/count/position/status. No addresses, government IDs, vehicles/VINs, precise location, uploaded media, social profile data, payment/bank data or analytics/ad profile is currently collected.

## 7. Third parties

PostgreSQL host (unknown) gets all lead data. Resend gets email, first name, code/link and email content. Upstash receives rate-limit keys containing IP plus count/TTL. Vercel-configured frontend and unidentified API host may receive HTTP/log metadata; confirmation query data may be logged. Instagram/TikTok receive data only on link click. No active Supabase/AWS/Cloudflare/Stripe/PayFast/analytics/Sentry integration.

## 8. Authentication

None active. No user model, sessions, passwords, OAuth, MFA, roles, guards or admin. `/auth/csrf` is only a public CSRF endpoint. Archived tag had full signup/login/logout/reset/verification/Google OAuth/MFA/account deletion and role-based marketplace APIs, but it is not live.

## 9. Cookies/tracking

One essential readable CSRF session cookie (default `vendrman_csrf`), referral `localStorage` (`vendr_ref`), loader `sessionStorage` (`vendr:intro-seen`). No GA/GTM/Meta/TikTok pixel/Hotjar/Clarity/PostHog/Mixpanel/Plausible/Segment/Sentry/Vercel Analytics/fingerprinting. Based on implemented storage, a non-essential-cookie consent banner probably is not required, but a valid disclosure is required and production provider behaviour must be verified.

## 10. Email

Resend sends one welcome email to new leads only. It includes first name, referral code/link and social links. Delivery is fire-and-forget with no queue/retry/delivery record. Duplicate signups receive no email. There is no unsubscribe/preference/suppression/double-opt-in. Product updates are stated as a purpose but no campaign implementation exists.

## 11. Legal pages

Only `/privacy`; explicitly placeholder, pending legal approval, and non-binding. No terms, cookie policy, referral/Founding terms, marketplace/client/creative/agency terms, refund/cancellation, dispute, complaints, content/IP, acceptable-use or community policies.

## 12. Privacy controls

Short form notice and privacy link only. Missing substantive notice, explicit marketing choice, consent records, unsubscribe, access/correction/deletion/export/objection, retention rules, breach process, privacy contact, Information Officer, PAIA material, age rules and cross-border disclosures. Manual DB deletion is the only documented deletion method.

## 13. Security controls

Strong DTO validation, Prisma parameterization, exact CORS allowlist, all-unsafe-method CSRF, secure headers, API enforcing CSP, web report-only CSP, HSTS, generic errors, structured request logs, startup env validation, Upstash production requirement, connection retries, atomic referral transactions, escaped email HTML. No active upload/SSRF/webhook/payment attack surface. Dependency audit found no known vulnerabilities.

## 14. Known vulnerabilities

P0: placeholder privacy page; unsupported public escrow/refund/payment/payout/guarantee claims. P1: duplicate email reveals entire existing lead without verification; no rights/unsubscribe/retention; possible real user/hash data tracked; unresolved destructive production migration/backup state; mandatory unused phone and indefinite IP/UA; limited bot controls and Redis fail-open fallback. P2: confirmation PII in URL, overbroad API response, non-durable email, non-enforcing CSP with no reporter, undefined log governance/topology, low-entropy name-derived codes, no observability/backups. Stale launch date and public preview link are lower priority.

## 15. Marketplace architecture

Archived creative marketplace intended client/artist/agency/admin users, profiles/categories, bookings/status/start codes, conversations/messages, reviews, notifications, support/disputes, admin configuration, commissions, payout holds/delays, tiers and media metadata. It would connect and transact, not merely classify listings. It is preserved at Git tag `archive/marketplace-v1` and dropped from current schema/source.

## 16. Payments

No active payment capability. Historic migrations modelled payment status, total/platform fee/artist payout, a Stripe-named intent field, then PayFast/provider references; provider fields were removed. Later archived workflow modelled 15% normal and 25% temporary commission plus payout/dispute states but not a current gateway. Public escrow/refund/48-hour payout language is unsupported.

## 17. Top launch blockers

1. Replace placeholder privacy page with approved notice.
2. Remove/qualify unsupported transaction/guarantee/benefit claims.
3. Fix unauthenticated duplicate-email PII disclosure.
4. Implement verified privacy-rights/deletion/correction/access process.
5. Separate marketing consent and build unsubscribe/suppression.
6. Define/minimise retention for phone/IP/UA/logs.
7. Verify/remediate tracked legacy users file.
8. Verify destructive migration, backup and restore state.
9. Publish referral/Founding terms or remove promises.
10. Identify production vendors/topology/regions and governance.

## 18. Questions for the founder

Confirm legal entity/Information Officer, launch geography/age, whether real traffic/data exists, actual API/DB/Vercel topology and regions, processor DPAs/cross-border terms, destructive migration and backup state, provenance of tracked users file, retention periods, why phone is required, whether updates are marketing, verification definition, Founding 100/referral rules, user/supplier types, Vendr’s contractual/payment role, money custody/escrow, commission/fees, payout guarantee, payment provider, support/disputes, backup/incident ownership, public exact counts, and the new approved launch date.
