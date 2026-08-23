// Frontend launch gate. Defaults to enabled (preserving current behaviour) so
// setting this up doesn't silently take the live signup form offline — an
// operator flips NEXT_PUBLIC_SIGNUP_ENABLED to "false" explicitly when they
// want the "reopening shortly" state instead. See docs/PRODUCTION_FRONTEND_RUNBOOK.md.
export function isSignupEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SIGNUP_ENABLED !== "false";
}
