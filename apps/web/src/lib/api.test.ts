import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// api.ts caches the CSRF token in a module-level variable so most requests
// don't need to re-fetch GET /api/auth/csrf. Each test here needs that cache
// empty to start, so the module is re-imported fresh per test rather than
// relying on the registry shared across `it()` blocks in this file.
const originalFetch = global.fetch;

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("lib/api CSRF handling", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("fetches a CSRF token once, reuses it for a normal write, and never asks for the cookie by name", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "token-1" }, 200))
      .mockResolvedValueOnce(jsonResponse({ success: true, message: "ok" }, 201));
    global.fetch = fetchMock as unknown as typeof fetch;

    const { createInsiderSignup } = await import("./api");
    const result = await createInsiderSignup({
      firstName: "Jo",
      lastName: "Doe",
      email: "jo@example.com",
      phoneNumber: "+27820000000",
      userType: "CLIENT",
      marketingConsent: false,
    });

    expect(result).toEqual({ success: true, message: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain("/auth/csrf");
    expect(fetchMock.mock.calls[1][0]).toContain("/prelaunch/insiders");
    const postHeaders = fetchMock.mock.calls[1][1].headers as Record<string, string>;
    expect(postHeaders["X-CSRF-Token"]).toBe("token-1");
  });

  it("refreshes a stale CSRF token exactly once and retries the same write with the new one", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "token-1" }, 200))
      .mockResolvedValueOnce(jsonResponse({ message: "invalid csrf token" }, 403))
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "token-2" }, 200))
      .mockResolvedValueOnce(jsonResponse({ success: true, message: "ok" }, 201));
    global.fetch = fetchMock as unknown as typeof fetch;

    const { createInsiderSignup } = await import("./api");
    const result = await createInsiderSignup({
      firstName: "Jo",
      lastName: "Doe",
      email: "jo@example.com",
      phoneNumber: "+27820000000",
      userType: "CLIENT",
      marketingConsent: false,
    });

    expect(result).toEqual({ success: true, message: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const firstPostHeaders = fetchMock.mock.calls[1][1].headers as Record<string, string>;
    const retryPostHeaders = fetchMock.mock.calls[3][1].headers as Record<string, string>;
    expect(firstPostHeaders["X-CSRF-Token"]).toBe("token-1");
    expect(retryPostHeaders["X-CSRF-Token"]).toBe("token-2");
  });

  it("never retries more than once — a second consecutive CSRF failure surfaces as an error", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "token-1" }, 200))
      .mockResolvedValueOnce(jsonResponse({ message: "invalid csrf token" }, 403))
      .mockResolvedValueOnce(jsonResponse({ csrfToken: "token-2" }, 200))
      .mockResolvedValueOnce(jsonResponse({ message: "invalid csrf token" }, 403));
    global.fetch = fetchMock as unknown as typeof fetch;

    const { createInsiderSignup, ApiError } = await import("./api");
    await expect(
      createInsiderSignup({
        firstName: "Jo",
        lastName: "Doe",
        email: "jo@example.com",
        phoneNumber: "+27820000000",
        userType: "CLIENT",
        marketingConsent: false,
      }),
    ).rejects.toBeInstanceOf(ApiError);

    // Exactly 4 calls: initial token + first write + one refresh + one retry.
    // Never a fifth — no unbounded retry loop.
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("surfaces a network failure as a friendly, actionable message via describeSignupError", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    global.fetch = fetchMock as unknown as typeof fetch;

    const { createInsiderSignup, describeSignupError } = await import("./api");
    let caught: unknown;
    try {
      await createInsiderSignup({
        firstName: "Jo",
        lastName: "Doe",
        email: "jo@example.com",
        phoneNumber: "+27820000000",
        userType: "CLIENT",
        marketingConsent: false,
      });
    } catch (err) {
      caught = err;
    }

    expect(describeSignupError(caught)).toMatch(/couldn't reach vendr/i);
  });
});
