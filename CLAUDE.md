# CLAUDE.md — Vendr

Rules for any AI-assisted session working in this repository. Read this file, then:

- `docs/VENDR_PRODUCT_SPEC.md` — what Vendr is, its target lifecycle, and terminology. Read at the start of every session.
- `docs/CODEBASE_AUDIT.md` — what actually exists today vs. the spec, including open issues and their status. Read at the start of every session.

## Ground rule: the codebase is authoritative

Inspect before modifying. Never assume a system exists because the product spec describes it — grep for it, read it, confirm it. Preserve working functionality. Extend existing systems; never create a second one that does roughly the same job. In particular, before adding any of the following, search for an existing implementation first: a `User`/account model, an auth/session mechanism, the API client (`apps/web/src/lib/api.ts`), the design system (`apps/web/src/components/ui/*`), or a state-management pattern. If one already exists and is inadequate, extend or replace it deliberately and say so — don't add a parallel one.

## Code quality

- Strict TypeScript everywhere. No `any`. No suppressing type or lint errors (`@ts-ignore`, `eslint-disable`, etc.) to make a check pass — fix the actual issue or explain why the rule doesn't apply, inline, briefly.
- Minimal new dependencies. Justify any new one in the PR/commit description: what it replaces or enables that the existing stack (NestJS, Prisma, Next.js, Tailwind, Vitest/Jest) doesn't already cover.

## Security

- No secrets, tokens, or credentials in code, comments, logs, or commit messages.
- Never store card data, ever — payments always go through a provider-hosted flow (see Payments below).
- No PII in logs or in any AI-generated output (chat responses, docs, reports). Reference field names and file paths, never values.
- Never commit a real `.env` file or a data dump/export. `apps/api/data/` is gitignored for exactly this reason — see `docs/CODEBASE_AUDIT.md`'s "Remediation status" for what happens when this rule is broken.

## POPIA / privacy

- Purpose limitation: collect only what a named, current feature needs.
- Data minimisation: don't add a field "for later."
- Marketing consent is explicit, separate from any other action (e.g. joining a waitlist), and timestamped when given. Never infer consent from an unrelated field (a phone number, a referral, etc.).
- Design for deletability and auditability from the start of any new personal-data-holding feature, even if the delete endpoint or audit table isn't built in the same pass — don't create a structure that makes it impossible later.
- Don't assume a feature is legally compliant. Flag legal-review items explicitly (in the PR description or a doc) rather than presenting an implementation as sign-off.

## Payments

- Provider-agnostic abstractions only in core logic: think in terms of `PaymentProvider`, `PaymentService`, `PaymentIntent`, `Payment`, `Refund`, `Payout` — not a specific vendor's SDK types leaking into domain code.
- No Stripe/Paystack/Yoco/Ozow/PayFast/etc. coupling outside a dedicated provider-adapter layer, once one exists.
- Never imply Vendr itself holds client funds — money moves through the external payment provider; Vendr's role is commission and payout orchestration, not custody.

## Database & git

- Additive migrations only. Never a destructive migration (dropped table/column, changed type that loses data) without an explicit, separate conversation with the repo owner first.
- Never rewrite migration history (no editing an already-applied migration file).
- Never force-push. Never rewrite git history. Never touch a branch you weren't asked to touch.
- Focused commits on the current branch are fine; pushing, opening PRs, or merging are separate, explicit asks.

## Terminology (fixed — don't drift)

Use exactly these terms in code, copy, and docs: **Vendr**, **Client**, **Creative** (a person) / **Creator** (a role/account type — both are acceptable and refer to the same thing; pick one per context and stay consistent within it), **Brief**, **Opportunity**, **Booking**, **Project**, **Deliverable**, **Commission**, **Payout**, **Founding Member**.

Never use **Job**, **Order**, or **Request** as a synonym for **Booking** — pick one word for one concept and use it everywhere that concept appears.

## Public-facing wording

- Launch timing: "Coming Soon" / "Launching Soon" only. Never invent or hardcode a launch date — see `apps/web/src/lib/launch-date.ts` for why (a stale hardcoded date previously froze a public countdown for two weeks).
- Legal entity name, and privacy/legal contact addresses, are configurable placeholders, not hardcoded facts — intended values are `privacy@vendr.studio` and `legal@vendr.studio`, but treat the actual registered entity name and any legal copy as pending owner/counsel sign-off until told otherwise (see `apps/web/src/content/legal/privacy-content.ts`).

## UI

Stay deliberately simple until a dedicated design pass. Don't add visual polish, animation, or new UI patterns to a feature branch that isn't about design — match the existing components in `apps/web/src/components/ui/`.

## Testing expectations

When a change touches any of the following, add or update tests for it specifically — these are the areas where a silent regression is expensive: state transitions (booking/verification/payout status changes), permissions (who can see/do what), consent (marketing consent persistence and independence from other fields), commission calculation, and payout eligibility.

## Reporting format

When asked to report on a piece of work, use exactly these sections, in order:

1. **Summary**
2. **Files Changed**
3. **Architecture Decisions**
4. **Tests & Validation** (exact commands run and their results — never claim a check is green without having run it in the session)
5. **Issues Found** (classified BLOCKER / HIGH / MEDIUM / LOW)
6. **Remaining Work**
7. **Recommended Next Step**
