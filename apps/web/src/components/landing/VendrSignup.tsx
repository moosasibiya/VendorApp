"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createInsiderSignup, describeSignupError } from "@/lib/api";
import { isSignupEnabled } from "@/lib/feature-flags";
import { clearReferralCode, readReferralCode } from "@/lib/referral-storage";
import { useScrollReveal } from "./useScrollReveal";
import { useMagnetic } from "./useMagnetic";

type FormState = "idle" | "loading" | "success" | "error";
type UserType = "CLIENT" | "ARTIST";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  role: "client" | "creative" | "";
  marketingConsent: boolean;
}

// Config switch for future phone-collection decisions. The active backend
// DTO still requires `phoneNumber` on every signup, so "optional"/"disabled"
// here only changes client-side UX — don't set this to anything but
// "required" until the API contract changes to match, or valid submissions
// will start failing server-side validation.
const PHONE_FIELD_MODE: "required" | "optional" | "disabled" = "required";

const PHONE_RE = /^\+?[0-9][0-9\s().\-]{6,30}$/;

// Shared with canSubmit below so the little "valid" marker next to each
// label can never disagree with whether the button is actually enabled.
const isValidName = (v: string) => v.trim().length >= 2;
const isValidEmailValue = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const isValidPhoneValue = (v: string) => v.trim().length >= 7;

function FieldCheck({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="v-field-check" aria-hidden="true" />;
}

const toApiUserType = (v: FormData["role"]): UserType | null => {
  if (v === "client") return "CLIENT";
  if (v === "creative") return "ARTIST";
  return null;
};

const ROLE_OPTIONS = [
  { value: "client",   label: "Client — I want to book creatives" },
  { value: "creative", label: "Creative — I want to be booked" },
] as const;

// Shown instead of the form when NEXT_PUBLIC_SIGNUP_ENABLED=false — keeps the
// page polished and honest rather than collecting details nothing will do
// anything with, or worse, faking a success state.
function SignupPausedNotice() {
  return (
    <div className="v-success" role="status">
      <div className="v-success-icon">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#d2dbff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v6l4 2" />
        </svg>
      </div>
      <h3>Insider registrations <span className="v-ital">reopening shortly.</span></h3>
      <p className="v-lead" style={{ margin: "0 auto", textAlign: "center" }}>
        We&apos;re putting the final pieces in place. Follow <em>@vendr.studio</em> so
        you don&apos;t miss the moment registrations reopen.
      </p>
    </div>
  );
}

export function VendrSignup() {
  const router = useRouter();
  const signupEnabled = isSignupEnabled();

  const [status, setStatus] = useState<FormState>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    firstName: "", lastName: "", email: "", phoneNumber: "", role: "", marketingConsent: false,
  });
  const [dropOpen, setDropOpen] = useState(false);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const dropTriggerRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const dropTriggerId = "vd-role-btn";
  const dropLabelId = "vd-role-label";
  const listboxId = "vd-role-listbox";

  const eyebrowRef = useScrollReveal<HTMLSpanElement>();
  const formWrapRef = useScrollReveal<HTMLDivElement>();

  useMagnetic(submitRef, 5);

  // Read (and validate/expire) any referral code captured by /insider/[code].
  // Reads localStorage, which doesn't exist during SSR, so this can only run
  // here, not during render.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReferralCode(readReferralCode());
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const role = (e as CustomEvent<string>).detail;
      if (role === "client" || role === "creative") setForm(prev => ({ ...prev, role }));
    };
    window.addEventListener("vendr:select-role", handler);
    return () => window.removeEventListener("vendr:select-role", handler);
  }, []);

  // Move focus into the listbox when it opens (ARIA APG "Select Only"
  // combobox pattern) so arrow keys work immediately, whether it was opened
  // by mouse or keyboard.
  useEffect(() => {
    if (!dropOpen) return;
    const options = dropRef.current?.querySelectorAll<HTMLLIElement>('[role="option"]');
    if (!options || options.length === 0) return;
    const selectedIndex = ROLE_OPTIONS.findIndex(o => o.value === form.role);
    options[selectedIndex >= 0 ? selectedIndex : 0]?.focus();
  }, [dropOpen, form.role]);

  const setField = (key: "firstName" | "lastName" | "email" | "phoneNumber") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (status === "error") { setStatus("idle"); setErrorMsg(null); }
      if (key === "phoneNumber") setPhoneError(null);
      setForm(prev => ({ ...prev, [key]: e.target.value }));
    };

  const closeDropdown = (returnFocus: boolean) => {
    setDropOpen(false);
    if (returnFocus) dropTriggerRef.current?.focus();
  };

  const setRole = (value: FormData["role"]) => {
    setForm(prev => ({ ...prev, role: value }));
    closeDropdown(true);
  };

  const focusOptionAt = (index: number) => {
    const options = dropRef.current?.querySelectorAll<HTMLLIElement>('[role="option"]');
    if (!options || options.length === 0) return;
    const clamped = ((index % options.length) + options.length) % options.length;
    options[clamped]?.focus();
  };

  const validatePhone = (): boolean => {
    if (PHONE_FIELD_MODE === "disabled") return true;
    const ph = form.phoneNumber.trim();
    if (PHONE_FIELD_MODE === "optional" && !ph) {
      setPhoneError(null);
      return true;
    }
    if (!PHONE_RE.test(ph)) {
      setPhoneError("Enter a valid number with country code, e.g. +27 82 000 0000");
      return false;
    }
    setPhoneError(null);
    return true;
  };

  const apiUserType = toApiUserType(form.role);
  const phoneOk =
    PHONE_FIELD_MODE === "disabled" ? true
    : PHONE_FIELD_MODE === "optional" ? (form.phoneNumber.trim().length === 0 || isValidPhoneValue(form.phoneNumber))
    : isValidPhoneValue(form.phoneNumber);

  const canSubmit =
    isValidName(form.firstName) &&
    isValidName(form.lastName) &&
    isValidEmailValue(form.email) &&
    phoneOk &&
    apiUserType !== null &&
    status !== "loading";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !apiUserType) return;
    if (!validatePhone()) return;
    setStatus("loading");
    setErrorMsg(null);
    try {
      await createInsiderSignup({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phoneNumber: form.phoneNumber.trim(),
        userType: apiUserType,
        ...(referralCode ? { referredBy: referralCode } : {}),
        marketingConsent: form.marketingConsent,
      });
      setStatus("success");
      window.dispatchEvent(new CustomEvent("vendr:insider-signup"));
      clearReferralCode();

      // No PII or programme state travels in the URL or route history —
      // /confirmed is a static, generic acknowledgement page. The API's
      // response deliberately doesn't say whether this email already
      // existed, so neither does this UI.
      router.push("/confirmed");
    } catch (err) {
      setErrorMsg(describeSignupError(err));
      setStatus("error");
    }
  };

  const onDropKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault();
      setDropOpen(true);
    } else if (e.key === "Escape") {
      setDropOpen(false);
    }
  };

  const onOptionKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setRole(ROLE_OPTIONS[index].value);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      focusOptionAt(index + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusOptionAt(index - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusOptionAt(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusOptionAt(ROLE_OPTIONS.length - 1);
    } else if (e.key === "Escape" || e.key === "Tab") {
      closeDropdown(e.key === "Escape");
    }
  };

  return (
    <section id="join" className="v-section v-signup">
      <div className="v-container">
        <div className="v-form-wrap">
          <span className="v-eyebrow vendr-reveal" ref={eyebrowRef}>
            04 · Early access
          </span>

          <h2>Step into the <span className="v-grad-text">spotlight.</span></h2>

          <p className="v-lead" style={{ margin: "18px auto 0", textAlign: "center" }}>
            {signupEnabled
              ? "Sign up for the Insider Programme and hear from us first."
              : "Registrations are paused while we finish getting ready."}
          </p>

          <div className="v-form vendr-reveal d1" ref={formWrapRef}>
            {!signupEnabled ? (
              <SignupPausedNotice />
            ) : status === "success" ? (
              <div className="v-success" role="status">
                <div className="v-success-icon">
                  <svg width="28" height="20" viewBox="0 0 28 20" fill="none" aria-hidden="true">
                    <path d="M2 10 L10 18 L26 2" stroke="#d2dbff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <h3>You&apos;re <span className="v-ital">on the list.</span></h3>
                <p className="v-lead" style={{ margin: "0 auto", textAlign: "center" }}>
                  Redirecting you to your confirmation…
                </p>
              </div>
            ) : (
              <form onSubmit={e => void submit(e)} noValidate>
                <div className="v-grid2">
                  <div className="v-field">
                    <label htmlFor="vd-fn">First name <FieldCheck show={isValidName(form.firstName)} /></label>
                    <input id="vd-fn" type="text" placeholder="First name" value={form.firstName} onChange={setField("firstName")} required />
                  </div>
                  <div className="v-field">
                    <label htmlFor="vd-ln">Last name <FieldCheck show={isValidName(form.lastName)} /></label>
                    <input id="vd-ln" type="text" placeholder="Last name" value={form.lastName} onChange={setField("lastName")} required />
                  </div>
                </div>

                <div className="v-field">
                  <label htmlFor="vd-em">Email address <FieldCheck show={isValidEmailValue(form.email)} /></label>
                  <input id="vd-em" type="email" placeholder="you@email.com" value={form.email} onChange={setField("email")} required />
                </div>

                {PHONE_FIELD_MODE !== "disabled" && (
                  <div className="v-field">
                    <label htmlFor="vd-ph">
                      Phone (with country code){PHONE_FIELD_MODE === "optional" ? " — optional" : ""}{" "}
                      <FieldCheck show={phoneOk && !phoneError && (PHONE_FIELD_MODE !== "optional" || form.phoneNumber.trim().length > 0)} />
                    </label>
                    <input
                      id="vd-ph"
                      type="tel"
                      placeholder="+27 82 000 0000"
                      value={form.phoneNumber}
                      onChange={setField("phoneNumber")}
                      onBlur={validatePhone}
                      required={PHONE_FIELD_MODE === "required"}
                      style={phoneError ? { borderColor: "rgba(255,107,107,.6)" } : undefined}
                    />
                    {phoneError && (
                      <p role="alert" style={{ marginTop: 6, fontFamily: "Manrope, sans-serif", fontSize: 12, color: "#ff6b6b" }}>{phoneError}</p>
                    )}
                    {/* Operational contact only — never implies marketing
                        consent. The checkbox below is the only thing that does. */}
                    <p style={{ marginTop: 6, fontFamily: "Manrope, sans-serif", fontSize: 11.5, color: "var(--v-muted-dim)" }}>
                      Used for booking and verification contact only — not for marketing.
                    </p>
                  </div>
                )}

                {/* Role dropdown */}
                <div className="v-field" ref={dropRef} style={{ position: "relative" }}>
                  <label id={dropLabelId} htmlFor={dropTriggerId}>I am joining as</label>
                  <div
                    ref={dropTriggerRef}
                    id={dropTriggerId}
                    role="button"
                    tabIndex={0}
                    aria-haspopup="listbox"
                    aria-expanded={dropOpen}
                    aria-labelledby={dropLabelId}
                    aria-controls={listboxId}
                    className={`v-select-trigger${dropOpen ? " open" : ""}`}
                    onClick={() => setDropOpen(o => !o)}
                    onKeyDown={onDropKeyDown}
                  >
                    <span style={{ color: form.role ? "var(--v-paper)" : "var(--v-muted-dim)" }}>
                      {form.role ? ROLE_OPTIONS.find(o => o.value === form.role)?.label : "Choose your path"}
                    </span>
                    <svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true" style={{ transform: dropOpen ? "rotate(180deg)" : "none", transition: "transform .3s", flexShrink: 0 }}>
                      <path d="M1 1L6 7L11 1" stroke="var(--v-muted)" strokeWidth="1.4" />
                    </svg>
                  </div>
                  {dropOpen && (
                    <ul id={listboxId} role="listbox" aria-labelledby={dropLabelId} className="v-select-listbox">
                      {ROLE_OPTIONS.map((opt, i) => (
                        <li
                          key={opt.value}
                          role="option"
                          aria-selected={form.role === opt.value}
                          className="v-select-option"
                          onClick={() => setRole(opt.value)}
                          onKeyDown={e => onOptionKeyDown(e, i)}
                          tabIndex={0}
                        >
                          {opt.label}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Genuinely optional, unchecked by default. Submitting the
                    form without checking this succeeds identically — joining
                    the Insider Programme never depends on it. */}
                <div className="v-field-check" style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 4 }}>
                  <input
                    id="vd-marketing"
                    type="checkbox"
                    checked={form.marketingConsent}
                    onChange={(e) => setForm(prev => ({ ...prev, marketingConsent: e.target.checked }))}
                    style={{ marginTop: 3 }}
                  />
                  <label htmlFor="vd-marketing" style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--v-muted)" }}>
                    Send me occasional Vendr updates (optional — separate from your Insider Programme access).
                  </label>
                </div>

                <div style={{ display: "flex", justifyContent: "center", marginTop: 18 }}>
                  <button
                    ref={submitRef}
                    type="submit"
                    disabled={!canSubmit}
                    className="v-btn v-btn-grad"
                    style={{ width: "100%", justifyContent: "center" }}
                  >
                    {status === "loading" ? "Submitting..." : "Join early access →"}
                  </button>
                </div>

                <p className="v-sr-only" aria-live="polite">
                  {status === "loading" ? "Submitting your details…" : ""}
                </p>

                {status === "error" && errorMsg && (
                  <p role="alert" style={{ marginTop: 14, fontFamily: "Manrope, sans-serif", fontSize: 13, color: "#ff6b6b", textAlign: "center" }}>{errorMsg}</p>
                )}

                <p className="v-form-note" style={{ marginTop: 24 }}>
                  Follow <em>@vendr.studio</em> on{" "}
                  <a href="https://instagram.com/vendr.studio" target="_blank" rel="noreferrer">Instagram</a>
                  {" "}+{" "}
                  <a href="https://tiktok.com/@vendr.studio" target="_blank" rel="noreferrer">TikTok</a>
                  {" "}for the earliest updates.
                </p>

                <p className="v-popia">
                  We&apos;ll use these details to manage your place in the Insider Programme,
                  send your confirmation, and track referrals. See our{" "}
                  <a href="/privacy">Privacy policy</a> for how your information is handled.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
