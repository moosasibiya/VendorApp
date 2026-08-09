const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

// In the browser: throw immediately if the var wasn't baked in at build time.
// This is not silent — it crashes the module rather than routing to localhost.
// During SSR/static generation (typeof window === "undefined") the check is skipped;
// api.ts is a client-only module and its fetch functions are never called server-side.
if (typeof window !== "undefined" && !apiBaseUrl) {
  throw new Error(
    "[api.ts] NEXT_PUBLIC_API_BASE_URL is not set. " +
    "Set it in your deployment environment before building for production."
  );
}

const API_BASE_URL = apiBaseUrl ?? "http://localhost:4000/api";

const CSRF_COOKIE_NAME = "vendrman_csrf";
const CSRF_HEADER_NAME = "X-CSRF-Token";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message?: string, details?: unknown) {
    super(message ?? `API request failed: ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function toApiError(error: unknown, fallbackMessage: string): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error) return new ApiError(0, fallbackMessage, { cause: error.message });
  return new ApiError(0, fallbackMessage);
}

function getCookieValue(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const cookie = document.cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : null;
}

// Cached in memory for the life of the page. The API's cookie name is
// configurable server-side (CSRF_COOKIE_NAME), so the client shouldn't
// assume it knows the name — it trusts the token GET /api/auth/csrf hands
// back in the JSON body instead. The cookie-name guess below only exists as
// a last-resort fallback for a response that, unexpectedly, has no JSON body.
let cachedCsrfToken: string | null = null;

async function fetchCsrfToken(): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/csrf`, {
      method: "GET",
      cache: "no-store",
      credentials: "include",
    });
  } catch (error) {
    throw toApiError(error, "Unable to reach the API.");
  }

  if (!response.ok) throw new ApiError(response.status, "Unable to initialize CSRF token");

  try {
    const data = (await response.json()) as { csrfToken?: string };
    if (typeof data.csrfToken === "string" && data.csrfToken) {
      cachedCsrfToken = data.csrfToken;
      return cachedCsrfToken;
    }
  } catch { /* fall through */ }

  return getCookieValue(CSRF_COOKIE_NAME);
}

async function ensureCsrfToken(): Promise<string | null> {
  if (cachedCsrfToken) return cachedCsrfToken;
  if (typeof window === "undefined") return null;
  return fetchCsrfToken();
}

async function performRequest(
  path: string,
  init: RequestInit,
  csrfToken: string | null,
): Promise<Response> {
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    cache: "no-store",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(csrfToken ? { [CSRF_HEADER_NAME]: csrfToken } : {}),
      ...(init.headers ?? {}),
    },
  });
}

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const isReadOnly = method === "GET" || method === "HEAD" || method === "OPTIONS";
  const csrfToken = isReadOnly ? null : await ensureCsrfToken();

  let response: Response;
  try {
    response = await performRequest(path, init ?? {}, csrfToken);
  } catch (error) {
    throw toApiError(error, "Unable to reach the API.");
  }

  // A cached token can go stale — expired session, mismatched double-submit
  // cookie, or the API process having restarted since we fetched it. Refresh
  // once and retry the same write; never more than once, so a genuinely
  // broken deployment fails fast instead of looping.
  if (!isReadOnly && response.status === 403 && csrfToken !== null) {
    cachedCsrfToken = null;
    let refreshed: string | null = null;
    try {
      refreshed = await fetchCsrfToken();
    } catch { /* fall through to the original 403 handling below */ }

    if (refreshed) {
      try {
        response = await performRequest(path, init ?? {}, refreshed);
      } catch (error) {
        throw toApiError(error, "Unable to reach the API.");
      }
    }
  }

  if (!response.ok) {
    let errorMessage: string | undefined;
    let details: unknown;
    try {
      const data = (await response.json()) as { message?: string | string[] };
      details = data;
      errorMessage = Array.isArray(data.message) ? data.message.join(", ") : data.message;
    } catch { /* ignore */ }
    throw new ApiError(response.status, errorMessage, details);
  }

  return (await response.json()) as T;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export type InsiderUserType = "CLIENT" | "ARTIST";

export type InsiderSignupInput = {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  userType: InsiderUserType;
  referredBy?: string;
  // Only ever set when NEXT_PUBLIC_MARKETING_CONSENT_FIELD_ENABLED is "true"
  // (see lib/feature-flags.ts). The active DTO does not whitelist this field
  // yet, so sending it today would be silently dropped by the API — never
  // include this key unless the backend has confirmed it accepts it, or the
  // UI would be recording a consent choice that's never actually persisted.
  marketingConsent?: boolean;
};

// The API returns a generic, non-identifying acknowledgement — it never
// confirms whether the email already existed and never echoes back name,
// phone, referral code/link, position, or status. Only `message` is read,
// and even that's optional: the exact wording is a backend concern that can
// change without this client needing to change too. Unknown/extra fields on
// the response are ignored rather than typed, so a richer future response
// shape doesn't require touching this client.
export type InsiderSignupResult = {
  success: true;
  message?: string;
};

// ─── API calls ────────────────────────────────────────────────────────────────

export async function createInsiderSignup(
  input: InsiderSignupInput,
): Promise<InsiderSignupResult> {
  const response = await getJson<{
    success?: boolean;
    message?: string;
    data?: { message?: string };
  }>("/prelaunch/insiders", { method: "POST", body: JSON.stringify(input) });

  return { success: true, message: response.message ?? response.data?.message };
}

export async function fetchInsiderStats(): Promise<{ insiderCount: number; total: number }> {
  const response = await getJson<{ data: { insiderCount: number; total: number } }>(
    "/prelaunch/stats",
  );
  return response.data;
}

// ─── Friendly, non-leaky error copy ──────────────────────────────────────────
// Never surfaces stack traces, internal error codes, or whether an email
// already exists — that's precisely the disclosure this hardening pass
// removes. 400s pass the server's validation message through: those are
// class-validator DTO messages meant for the end user (e.g. "phoneNumber
// must be longer than or equal to 7 characters"), not infrastructure detail.
export function describeSignupError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Something went wrong. Please try again.";
  }
  if (error.status === 0) {
    return "We couldn't reach Vendr. Check your connection and try again.";
  }
  if (error.status === 429) {
    return "You're submitting a little too fast. Please wait a minute and try again.";
  }
  if (error.status === 403) {
    return "Your session timed out. Please try submitting again.";
  }
  if (error.status === 400 && error.message) {
    return error.message;
  }
  if (error.status >= 500) {
    return "Something went wrong on our end. Please try again in a moment.";
  }
  return "Something went wrong. Please try again.";
}
