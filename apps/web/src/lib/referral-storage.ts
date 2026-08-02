// Persists the referral code captured from /insider/[code] until signup.
// Wrapped with a version + timestamp so corrupted/stale/foreign values never
// reach the API, and so attribution expires on its own rather than sitting
// in localStorage indefinitely.

export const VENDR_REF_KEY = "vendr_ref";

// Long enough to cover a realistic "saw a link, signed up a few weeks later"
// gap without keeping stale attribution around forever.
const REFERRAL_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Matches the backend's generated shape (PREFIX-SUFFIX, both uppercase
// alphanumeric — see apps/api prelaunch.service.ts generateReferralCode).
// Deliberately permissive on length: this exists to keep garbage/injection-
// shaped values out of the stored value and the API payload, not to be the
// authoritative definition of a valid code (the server still validates that).
const REFERRAL_CODE_RE = /^[A-Z0-9]{1,24}-[A-Z0-9]{2,12}$/;

type StoredReferral = { code: string; storedAt: number; v: 1 };

function sanitizeCode(raw: string): string | null {
  const code = raw.trim().toUpperCase();
  return REFERRAL_CODE_RE.test(code) ? code : null;
}

export function storeReferralCode(raw: string): void {
  const code = sanitizeCode(raw);
  if (!code) return;
  try {
    const value: StoredReferral = { code, storedAt: Date.now(), v: 1 };
    localStorage.setItem(VENDR_REF_KEY, JSON.stringify(value));
  } catch {
    // localStorage unavailable (private browsing, quota, etc.) — referral
    // attribution is a nice-to-have, never worth surfacing an error for.
  }
}

export function readReferralCode(): string | null {
  let raw: string | null;
  try {
    raw = localStorage.getItem(VENDR_REF_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<StoredReferral>;
    if (typeof parsed.code !== "string" || typeof parsed.storedAt !== "number") {
      clearReferralCode();
      return null;
    }
    if (Date.now() - parsed.storedAt > REFERRAL_TTL_MS) {
      clearReferralCode();
      return null;
    }
    const sanitized = sanitizeCode(parsed.code);
    if (!sanitized) {
      clearReferralCode();
      return null;
    }
    return sanitized;
  } catch {
    // Corrupted JSON (including a pre-existing plain-string value from
    // before this wrapper existed) — never let a bad stored value break signup.
    clearReferralCode();
    return null;
  }
}

export function clearReferralCode(): void {
  try {
    localStorage.removeItem(VENDR_REF_KEY);
  } catch {
    // ignore
  }
}
