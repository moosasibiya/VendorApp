.PHONY: dev db:migrate db:reset test

dev:
	docker compose up -d --wait
	pnpm dev

db:migrate:
	pnpm --filter @vendorapp/api run db:migrate

# No seed target: the only table (prelaunch_leads) starts empty and is
# populated by real signups. Add one back here if a future feature needs
# fixture data.

db:reset:
	pnpm --filter @vendorapp/api run db:reset

test:
	docker compose up -d --wait
	pnpm run db:migrate
	pnpm --filter @vendorapp/api run test -- --runInBand
	pnpm --filter @vendorapp/api run test:e2e -- --runInBand
