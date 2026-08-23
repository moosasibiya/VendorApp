-- Additive only. Adds explicit, separate marketing-consent tracking to
-- prelaunch_leads — distinct from Insider Programme / waitlist membership.
-- Every existing row defaults to false/NULL, which is accurate: no signup
-- before this migration ever captured a consent choice at all.
ALTER TABLE "prelaunch_leads"
  ADD COLUMN "marketingConsent" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "marketingConsentAt" TIMESTAMP(3);
