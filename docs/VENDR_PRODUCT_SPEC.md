# Vendr Product Spec

This is the product source of truth: what Vendr is building toward. It is deliberately separate from `docs/CODEBASE_AUDIT.md`, which tracks what actually exists in the codebase right now. Read both — this doc describes the target; the audit describes the gap between the target and today's code. Anything below marked **TARGET** is not yet implemented; treat it as design intent, not a description of current behavior.

## Overview

Vendr is a South African managed creative-services marketplace. The full intended lifecycle is:

**Discovery → Brief → Matching → Booking → Contract → Payment → Project → Deliverables → Approval → Payout → Review**

Launch market is Cape Town first, expanding to the rest of South Africa. No geography-specific assumptions belong in core architecture (currency, locale, and region should be configurable, not hardcoded to one city or province) — the Cape Town-first rollout is a go-to-market decision, not a technical constraint. Users must be 18 or older to register, in either role.

## Roles

Two roles, both first-class:

- **Client** — an individual, business, brand, agency, event organiser, marketing team, or production company that wants to book a Creative.
- **Creator** (a person in this role is a **Creative**) — an independent creative professional offering services through the platform.

**Multi-role by design:** a single account is not restricted to one role. The architecture must allow a person to hold both Client and Creator roles concurrently — these are not mutually exclusive account types, and nothing in the data model should force a choice between them.

## Creator verification — **TARGET, NOT YET IMPLEMENTED**

Verification is a manual trust review, not a self-declared flag. It evaluates: identity, portfolio quality and consistency, professionalism, communication, and operational fit (can this person reliably deliver against the kind of briefs Vendr sends them).

Target lifecycle:

```
NOT_SUBMITTED → SUBMITTED → UNDER_REVIEW → CHANGES_REQUESTED → APPROVED
                                                              → REJECTED
                                          (from any active state) → SUSPENDED
```

`CHANGES_REQUESTED` loops back to a resubmission, which returns to `UNDER_REVIEW`. `SUSPENDED` is reachable from `APPROVED` (post-launch conduct/quality issue), not only from the initial review.

## Founding 100

The first 100 **ACCEPTED** creatives (i.e., that have completed the verification lifecycle above and reached `APPROVED`) qualify as Founding Members. Benefits:

- Fixed 10% commission for the first six months of active earning (the clock-start trigger — acceptance date vs. first paid booking vs. something else — is an **unresolved decision**, see below).
- Priority consideration for matching against briefs.
- A permanent Founding Member badge on their profile.
- Early access to new platform features.
- A standing channel of influence on product feedback/roadmap.

**Founding 100 count is independent of the public waitlist/signup counter.** They measure different things — total interest (anyone who joined the waitlist, either role) vs. a specific creative-acceptance programme — and must never be the same number reused or clamped to look like the other. After the 100th acceptance, creative applications remain open under standard (non-Founding) terms; the programme does not gate signups, only the bonus commission/badge/priority track.

## Referrals — **TARGET, NOT YET IMPLEMENTED (beyond raw counting)**

A referral is not "successful" the moment someone signs up with a code. It succeeds only once all of the following are true:

1. The referred person is a creative who completes onboarding, **and**
2. is accepted (reaches `APPROVED` in the verification lifecycle above), **and**
3. completes their first paid booking.

Rewards are non-cash: commission-rate reduction, platform credits, or other in-platform benefits — never a cash payout for referring someone. Model this as a lifecycle with distinct states (e.g. `REFERRED → ONBOARDED → ACCEPTED → FIRST_BOOKING_COMPLETE → REWARDED`), not a single incrementing counter. A raw referral count is a fine interim signal but is not the same thing as this lifecycle and must not be presented as if it were.

## Bookings — **TARGET, NOT YET IMPLEMENTED**

Vendr is a managed marketplace: Vendr mediates the booking, not just a directory that connects two parties who then transact off-platform. Target booking state machine:

```
DRAFT → SUBMITTED → MATCHING → AWAITING_CREATIVE → CREATIVE_SELECTED
      → AWAITING_PAYMENT → CONFIRMED → IN_PROGRESS → DELIVERED
      → IN_REVIEW → COMPLETED
```

Exceptional states, reachable from more than one point in the happy path above: `CANCELLED`, `DISPUTED`, `REFUND_PENDING`, `REFUNDED`, `PARTIALLY_REFUNDED`. Transitions must be controlled (a state machine with guarded transitions), not loose status strings that any code path can set to any value.

## Payments — **TARGET, NOT YET IMPLEMENTED**

The client pays before work begins, through an external marketplace payment provider. **No specific provider has been chosen** — this is an unresolved decision (see below) — and core logic must be written provider-agnostically from day one: domain code should talk to `PaymentProvider`/`PaymentService`/`PaymentIntent`/`Payment`/`Refund` abstractions, never a specific vendor's SDK types. Vendr never stores card data, and Vendr does not itself hold client funds — the provider does, until payout.

### Payouts — **TARGET, NOT YET IMPLEMENTED**

Payout eligibility: **client approval OR review-period expiry without a dispute** (whichever happens first). Once eligible, payout follows within **approximately 48 hours of eligibility** — never described as "48 hours after delivery," since delivery and eligibility are different events (a client can approve early, or the review period can simply expire).

Target states:

```
NOT_ELIGIBLE → PENDING → ELIGIBLE → PROCESSING → PAID
                                                → FAILED
                                    → HELD (from PENDING or ELIGIBLE)
```

## Disputes — **TARGET, NOT YET IMPLEMENTED**

Structured process, not ad hoc resolution: receive the dispute → gather evidence from both sides → review against the agreed deliverables (what was actually promised in the booking/contract) → resolve → record the resolution → apply any financial adjustment (refund/partial refund/payout hold) → close. Every step must leave an audit trail — who did what, when, and why the resolution went the way it did.

## Revenue model

Commission on successful bookings is the current, primary revenue mechanism. Architecture must not hardcode commission as the *only possible* billing concept — leave room for a subscription tier, a listing fee, or another mechanism later without a rewrite. This doesn't mean building those now; it means not baking "commission is the only kind of charge that will ever exist" into core types.

## Consent & privacy

- Joining the waitlist (or the platform generally) is never itself marketing consent. They are recorded separately, and consent is explicit and timestamped when given.
- Phone numbers are collected for operational purposes only (booking coordination, verification contact) and never imply marketing consent.
- Retention is purpose-limited. Don't invent a retention period where none has been decided — flag it as unresolved (see below) rather than picking an arbitrary number.
- POPIA principles (purpose limitation, data minimisation, lawful basis, subject rights, security safeguards) apply to every feature that touches personal data, not only the ones explicitly called out here.
- **Legal pages installed 2026-08-23**: `/privacy` (Privacy Policy) and `/terms` (Waitlist Terms) are live, publicly crawlable, linked from the site footer and from a notice on the signup form, and no longer gated behind a DRAFT banner. Content is owner-provided; legal entity name and contact emails render from `apps/web/src/lib/legal-config.ts`, not hardcoded. **This copy has not been reviewed by an attorney** — see Unresolved decisions below. Installing it publicly was an explicit instruction for this pass, not a substitute for that review.

## Current implementation status

As of `docs/CODEBASE_AUDIT.md` (2026-08-23) and the remediation pass that followed it: the live backend is a single-table waitlist API (Prisma model `PrelaunchLead`) backing an Insider Programme signup form, referral capture (raw count + live rank, not the lifecycle described above), and a public/founding signup counter (now split into independent `insiderCount`/`foundingCount` queries, per that remediation). There is no authentication, no booking system, no payments, and no creator-verification lifecycle in the running product today. A separate, unlinked frontend route group (`apps/web/src/app/(app)`) contains a fully built UI shell (bookings, explore, messages, creator profiles, etc.) running entirely on static mock data with no backend behind it — a preview of the target product shape, not a working feature. Treat every **TARGET** section above as a roadmap, not a status report.

## Unresolved decisions (owner input required)

These are not engineering calls — they need a founder/business/legal decision before the corresponding TARGET section above can be built correctly:

- **Legal entity name** — the registered company name to appear in the privacy policy, contracts, and legal footers. Until set (via `NEXT_PUBLIC_LEGAL_ENTITY_NAME`), `/privacy` and `/terms` render interim wording rather than a guessed or hardcoded name.
- **Attorney/Information-Officer review of `/privacy` and `/terms`** — the copy installed 2026-08-23 is owner-provided and technically fact-checked against the codebase (see `docs/CODEBASE_AUDIT.md`'s corresponding session report for the specific corrections made), but has not been reviewed by counsel or signed off by an Information Officer. Treat it as live-but-provisional, not final.
- **Payment provider** — which South African payment provider Vendr integrates with (informs the shape of the `PaymentProvider` adapter, but not core domain logic, which must stay provider-agnostic regardless of the choice).
- **Production backend host and production database provider unconfirmed** — checked 2026-08-24 (see `docs/CODEBASE_AUDIT.md`'s corresponding session report for full evidence). More fundamentally: `vendr.studio` and `www.vendr.studio` do not currently resolve to the Vendr application at all — both serve a South African domain registrar's domain-forwarding product (`domains.co.za`, expired self-signed certificate, `Server: Apache/2`, redirecting to a nonsensical `http://SMTP.GOOGLE.COM` target), not Vercel, Railway, Render, Fly, or any application host. There is no live site to extract an API origin or platform fingerprint from, so neither the backend host nor the database provider could be identified — both remain fully unconfirmed, and the privacy policy's processor list was left unedited rather than guessed at.
- **Standard commission rate** for non-Founding creatives (Founding Members get a fixed 10% for six months — what's the rate after that, and for creatives who join outside the Founding 100?).
- **Review-period length** — how long a client has to approve or dispute a delivered booking before payout eligibility triggers automatically.
- **Founding-commission clock-start trigger** — does the six-month reduced-commission window start at acceptance (`APPROVED`), at first paid booking, or something else?
- **Public launch date** — when the countdown/copy can show a real date instead of "Coming Soon."
- **Whether phone number becomes optional at the waitlist stage** — it is currently mandatory; whether that should change is a product call, not something this doc pre-decides.
- **Git history purge on branches other than `prod/frontend-hardening`** — the credential-data exposure documented in `docs/CODEBASE_AUDIT.md` has been purged and force-pushed on `prod/frontend-hardening` only (2026-08-24). It is confirmed still present on GitHub via `main` (the default branch) and 14 other branches, none of which were in scope for that pass. Purging `main` needs its own explicit authorization and a fresh backup/coverage check — see `docs/CODEBASE_AUDIT.md`'s Remediation status for why it wasn't done alongside the first branch.
