import { beforeEach, describe, expect, it } from "vitest";
import { VENDR_REF_KEY, clearReferralCode, readReferralCode, storeReferralCode } from "./referral-storage";

describe("lib/referral-storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("stores and reads back a valid referral code, normalized to uppercase", () => {
    storeReferralCode("jodoe-a1b2");
    expect(readReferralCode()).toBe("JODOE-A1B2");
  });

  it("rejects and silently drops a malformed/garbage code — nothing is stored", () => {
    storeReferralCode("<script>alert(1)</script>");
    expect(readReferralCode()).toBeNull();
    expect(window.localStorage.getItem(VENDR_REF_KEY)).toBeNull();
  });

  it("expires a stored code older than the retention window", () => {
    const expired = { code: "JODOE-A1B2", storedAt: Date.now() - 31 * 24 * 60 * 60 * 1000, v: 1 };
    window.localStorage.setItem(VENDR_REF_KEY, JSON.stringify(expired));

    expect(readReferralCode()).toBeNull();
    // Reading an expired value also cleans it up rather than leaving it behind.
    expect(window.localStorage.getItem(VENDR_REF_KEY)).toBeNull();
  });

  it("treats a still-fresh stored code as valid", () => {
    const fresh = { code: "JODOE-A1B2", storedAt: Date.now() - 1000, v: 1 };
    window.localStorage.setItem(VENDR_REF_KEY, JSON.stringify(fresh));

    expect(readReferralCode()).toBe("JODOE-A1B2");
  });

  it("handles corrupted (non-JSON, pre-existing plain-string) values safely instead of throwing", () => {
    window.localStorage.setItem(VENDR_REF_KEY, "JODOE-A1B2");

    expect(() => readReferralCode()).not.toThrow();
    expect(readReferralCode()).toBeNull();
    expect(window.localStorage.getItem(VENDR_REF_KEY)).toBeNull();
  });

  it("clears the stored code", () => {
    storeReferralCode("JODOE-A1B2");
    clearReferralCode();
    expect(readReferralCode()).toBeNull();
  });

  it("never stores personal information alongside the code", () => {
    storeReferralCode("JODOE-A1B2");
    const raw = window.localStorage.getItem(VENDR_REF_KEY);
    expect(raw).not.toMatch(/@/); // no email
    expect(JSON.parse(raw!)).toEqual({ code: "JODOE-A1B2", storedAt: expect.any(Number), v: 1 });
  });
});
