// Frontend launch gate. Defaults to enabled (preserving current behaviour) so
// setting this up doesn't silently take the live signup form offline — an
// operator flips NEXT_PUBLIC_SIGNUP_ENABLED to "false" explicitly when they
// want the "reopening shortly" state instead. See docs/PRODUCTION_FRONTEND_RUNBOOK.md.
export function isSignupEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SIGNUP_ENABLED !== "false";
}

// Off by default: the active prelaunch DTO doesn't whitelist a marketing-
// consent field yet, so rendering this checkbox and sending its value would
// record a choice the backend silently discards. Flip to "true" only once
// the backend accepts `marketingConsent` on POST /api/prelaunch/insiders —
// see InsiderSignupInput in lib/api.ts.
export function isMarketingConsentFieldEnabled(): boolean {
  return process.env.NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED === "true";
}
