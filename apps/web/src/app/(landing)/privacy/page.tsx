import type { Metadata } from "next";
import Link from "next/link";
import {
  isPrivacyContentApproved,
  PRIVACY_EFFECTIVE_DATE,
  PRIVACY_SECTIONS,
} from "@/content/legal/privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Vendr Studios collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  const approved = isPrivacyContentApproved();
  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(60% 50% at 50% 0%, rgba(101,34,99,.28) 0%, transparent 60%), " +
          "radial-gradient(70% 55% at 50% 110%, rgba(31,45,107,.28) 0%, transparent 70%), " +
          "linear-gradient(180deg, #00001e 0%, #000005 100%)",
        color: "#cfe9ff",
      }}
    >
      {/* Nav */}
      <nav
        style={{
          position: "sticky",
          top: 0,
          zIndex: 60,
          padding: "16px clamp(20px,5vw,56px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(0,0,15,.55)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          borderBottom: "1px solid rgba(207,233,255,.09)",
        }}
      >
        <Link
          href="/"
          style={{
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            fontWeight: 300,
            fontSize: "clamp(13px,2.2vw,16px)",
            letterSpacing: "0.36em",
            textTransform: "uppercase",
            color: "#cfe9ff",
            textDecoration: "none",
          }}
        >
          VENDR<span style={{ color: "#b58bd6" }}>.</span>STUDIO
        </Link>
        <Link
          href="/#join"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontFamily: "var(--font-oswald), Oswald, sans-serif",
            fontWeight: 400,
            fontSize: 10,
            letterSpacing: "0.3em",
            textTransform: "uppercase",
            color: "#cfe9ff",
            textDecoration: "none",
            padding: "9px 16px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #1f2d6b, #652263)",
            border: "none",
          }}
        >
          Join the waitlist
        </Link>
      </nav>

      {/* Content */}
      <main
        style={{
          maxWidth: 720,
          margin: "0 auto",
          padding: "clamp(48px,8vw,96px) clamp(20px,5vw,48px) clamp(64px,10vw,120px)",
        }}
      >
        {/* Header */}
        <div style={{ marginBottom: "clamp(40px,6vw,64px)" }}>
          <p
            style={{
              fontFamily: "var(--font-oswald), Oswald, sans-serif",
              fontWeight: 300,
              fontSize: 10,
              letterSpacing: "0.46em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              marginBottom: 16,
            }}
          >
            Legal · Privacy
          </p>
          <h1
            style={{
              fontFamily: "var(--font-oswald), Oswald, sans-serif",
              fontWeight: 300,
              fontSize: "clamp(32px,6vw,56px)",
              lineHeight: 0.95,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: "#cfe9ff",
              margin: "0 0 20px",
            }}
          >
            Privacy Policy
          </h1>
          <p
            style={{
              fontFamily: "Manrope, var(--font-manrope), sans-serif",
              fontWeight: 300,
              fontSize: 13,
              lineHeight: 1.65,
              color: "rgba(207,233,255,.55)",
              margin: "0 0 8px",
            }}
          >
            Vendr Studios (Pty) Ltd · South Africa
          </p>
          <p
            style={{
              fontFamily: "Manrope, var(--font-manrope), sans-serif",
              fontWeight: 300,
              fontSize: 12,
              color: "rgba(207,233,255,.35)",
              margin: 0,
              letterSpacing: "0.04em",
            }}
          >
            Effective date: {PRIVACY_EFFECTIVE_DATE ?? "[PENDING APPROVED LEGAL COPY]"}
          </p>

          {/* Draft banner — driven by content/legal/privacy-content.ts, not a
              separate flag: this can only ever stop rendering once every
              placeholder section has actually been replaced with approved
              copy, so there's no way to silently mark this "done" while
              placeholder text is still live. */}
          {!approved && (
            <div
              style={{
                marginTop: 24,
                padding: "12px 16px",
                borderRadius: 8,
                border: "1px solid rgba(201,169,110,.35)",
                background: "rgba(201,169,110,.06)",
                fontFamily: "Manrope, sans-serif",
                fontSize: 12,
                color: "rgba(201,169,110,.9)",
                letterSpacing: "0.02em",
                lineHeight: 1.6,
              }}
            >
              <strong style={{ fontWeight: 600 }}>Draft — not yet approved.</strong>{" "}
              This page is a structural placeholder. Legal copy is pending review. Do not treat this as a binding policy.
            </div>
          )}
        </div>

        {/* Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: "clamp(32px,5vw,48px)" }}>
          {PRIVACY_SECTIONS.map(({ heading, body }) => (
            <section key={heading}>
              <h2
                style={{
                  fontFamily: "var(--font-oswald), Oswald, sans-serif",
                  fontWeight: 400,
                  fontSize: "clamp(14px,2vw,18px)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#cfe9ff",
                  margin: "0 0 12px",
                }}
              >
                {heading}
              </h2>
              <p
                style={{
                  fontFamily: "Manrope, var(--font-manrope), sans-serif",
                  fontWeight: 300,
                  fontSize: 14,
                  lineHeight: 1.75,
                  color: body.startsWith("[PENDING")
                    ? "rgba(201,169,110,.7)"
                    : "rgba(207,233,255,.62)",
                  margin: 0,
                  fontStyle: body.startsWith("[PENDING") ? "italic" : "normal",
                }}
              >
                {body}
              </p>
            </section>
          ))}
        </div>

        {/* Footer nav */}
        <div
          style={{
            marginTop: "clamp(48px,8vw,80px)",
            paddingTop: 32,
            borderTop: "1px solid rgba(207,233,255,.09)",
            display: "flex",
            gap: 24,
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              fontFamily: "Manrope, sans-serif",
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              textDecoration: "none",
            }}
          >
            ← Back to Home
          </Link>
          <Link
            href="/#join"
            style={{
              fontFamily: "Manrope, sans-serif",
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(207,233,255,.45)",
              textDecoration: "none",
            }}
          >
            Join the Waitlist
          </Link>
        </div>
      </main>
    </div>
  );
}
