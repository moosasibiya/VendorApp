# Vendr Studios API

NestJS API backing the Vendr prelaunch site, backed by PostgreSQL via Prisma. This is a waitlist/Insider Programme API today — there is no authentication system, no Google OAuth, and no marketplace functionality in the running app. See `docs/ARCHIVE.md` at the repo root for what was built and later archived, `docs/CODEBASE_AUDIT.md` for a full inventory of what exists now, and `docs/VENDR_PRODUCT_SPEC.md` for what the product is building toward.

## Prerequisites

- Node.js 20+
- pnpm (see the `packageManager` field in the repo root `package.json` for the exact pinned version)
- Docker Desktop (or another local Docker engine) running, for local Postgres/Redis

## First run

From the repository root:

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
docker compose up -d --wait postgres redis
pnpm --filter @vendorapp/api run prisma:generate
pnpm --filter @vendorapp/api run db:migrate
pnpm dev
```

PowerShell equivalent:

```powershell
cd C:\path\to\VendorApp
pnpm install
if (!(Test-Path .env)) { Copy-Item .env.example .env }
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
if (!(Test-Path apps/web/.env.local)) { Copy-Item apps/web/.env.example apps/web/.env.local }
docker compose up -d --wait postgres redis
pnpm --filter @vendorapp/api run prisma:generate
pnpm --filter @vendorapp/api run db:migrate
pnpm dev
```

There is no seed script — `prelaunch_leads` starts empty and is populated by real signups through the API.

## Local URLs

- API: `http://localhost:4000/api`
- Web: `http://localhost:3000`
- Health (readiness, includes a DB check): `http://localhost:4000/api/health`
- Health (liveness only): `http://localhost:4000/api/health/live`

## Environment variables

The canonical reference is `apps/api/.env.example` — every variable there has an inline comment explaining its purpose and whether it's required in production. Summary:

- `DATABASE_URL` / `DIRECT_URL` — Prisma's Postgres connection strings.
- `WEB_ORIGIN` — allowed web app origin(s) for CORS and referral/invite links. **Required in production.**
- `RESEND_API_KEY` / `EMAIL_FROM` — transactional email (Resend). **Both required in production**; without them the API throws at startup in production, and silently skips sending in development.
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` — distributed rate limiting (Upstash Redis). **Both required in production**; falls back to a process-local in-memory limiter in development, which doesn't hold up under horizontal scaling.
- `RATE_LIMIT_KEY_PREFIX` — optional namespace prefix for rate-limit keys.
- `CSRF_COOKIE_NAME` / `CSRF_COOKIE_SAME_SITE` / `CSRF_COOKIE_SECURE` / `CSRF_COOKIE_DOMAIN` — double-submit CSRF cookie configuration. `CSRF_COOKIE_SECURE` auto-detects from `NODE_ENV` if unset.
- `TRUST_PROXY` — set `true` behind a reverse proxy/load balancer so `req.ip` reflects the real client IP (used for rate limiting).
- `NODE_ENV`, `PORT` — standard.

There is no `JWT_SECRET`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, or any other auth-related env var — the auth system that once used them was removed (`docs/ARCHIVE.md`). If auth is reintroduced, add its env vars back here and to `apps/api/.env.example` at that point.

## What's actually here

Endpoints (all under the `/api` prefix):

- `GET /api/health/live` — liveness, no dependency checks.
- `GET /api/health` — readiness, includes a live Postgres check.
- `GET /api/auth/csrf` — mints the double-submit CSRF cookie/token pair. No session or user concept — this is pure CSRF plumbing kept at this path for frontend compatibility.
- `POST /api/prelaunch/insiders` — the only public write endpoint: Insider Programme / waitlist signup, with referral capture and optional marketing consent.
- `GET /api/prelaunch/stats` — public counts: total waitlist signups and the (independent) Founding 100 count.

## Database commands

```bash
pnpm --filter @vendorapp/api run prisma:generate
pnpm --filter @vendorapp/api run db:migrate       # prisma migrate dev, local only
pnpm --filter @vendorapp/api run migrate:deploy    # prisma migrate deploy, for staging/production
pnpm --filter @vendorapp/api run migrate:status
pnpm --filter @vendorapp/api run db:reset          # prisma migrate reset --force, local only — destroys local data
```

Migrations are additive-only going forward (see `CLAUDE.md` at the repo root). One historical migration, `20260715120000_drop_marketplace_and_auth_tables`, was destructive by design — it removed a previously-built marketplace/auth schema that predates the current waitlist-only product. Do not run `migrate:deploy` against any database that might still hold data from that schema without reading that migration file first.

## Local convenience commands

From the repository root:

```bash
make dev        # docker compose up -d --wait && pnpm dev
make db:migrate
make test       # docker compose up -d --wait, migrate, then API unit + e2e tests
```

Or the equivalent `pnpm` scripts directly: `pnpm run dev:local`, `pnpm run db:migrate`, `pnpm test`.

## Testing

```bash
pnpm --filter @vendorapp/api run test        # unit tests, no external services needed
pnpm --filter @vendorapp/api run test:e2e    # e2e tests — requires local Postgres (docker compose up -d --wait postgres)
```

## Troubleshooting

- If `docker compose up -d --wait` fails, start Docker Desktop first.
- If Prisma cannot connect to `localhost:5432`, confirm the `postgres` container is healthy with `docker compose ps`.
- If port `5432` is already taken, set `POSTGRES_PORT=5433` in the root `.env`, then update `DATABASE_URL`/`DIRECT_URL` in `apps/api/.env` to match, and restart with `docker compose up -d --wait postgres`.
- If the API fails to start with a "Missing required environment variables" error, confirm `apps/api/.env` exists and matches the current `apps/api/.env.example` — it will list exactly which variable is missing.
