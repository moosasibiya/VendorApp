// Central source of truth for the /privacy route's content and approval
// state. Keeping this separate from the page component means:
//   1. Legal/founder review is a diff to one file, not a hunt through JSX.
//   2. The page can enforce "never present unapproved copy as final" in one
//      place instead of every render path having to remember to check.
//
// NOTE TO LEGAL TEAM: every [PENDING APPROVED LEGAL COPY] block below is a
// structural placeholder. Do not flip PRIVACY_CONTENT_STATUS to "APPROVED"
// until every one of them has been replaced with reviewed, POPIA-compliant
// text signed off by counsel and the Information Officer.

export type LegalContentStatus = "DRAFT" | "APPROVED";

export const PRIVACY_CONTENT_STATUS: LegalContentStatus = "DRAFT";

// Set once, at the same time the copy is approved — never guessed or
// invented ahead of that.
export const PRIVACY_EFFECTIVE_DATE: string | null = null;

export type PrivacySection = { heading: string; body: string };

export const PRIVACY_SECTIONS: PrivacySection[] = [
  {
    heading: "1. Who We Are",
    body: "[PENDING APPROVED LEGAL COPY — company name, registration number, registered address, information officer details]",
  },
  {
    heading: "2. Information We Collect",
    body: "[PENDING APPROVED LEGAL COPY — categories of personal information collected (name, email, phone, device/browser data, referral codes), lawful basis for collection under POPIA]",
  },
  {
    heading: "3. How We Use Your Information",
    body: "[PENDING APPROVED LEGAL COPY — purposes: prelaunch access management, referral tracking, communication; optional marketing communications tracked separately from core waitlist processing]",
  },
  {
    heading: "4. Sharing of Information",
    body: "[PENDING APPROVED LEGAL COPY — third-party processors (email provider, hosting, rate-limiting), no sale of personal data, cross-border transfer disclosure where applicable]",
  },
  {
    heading: "5. Retention",
    body: "[PENDING APPROVED LEGAL COPY — retention periods per category, deletion policy]",
  },
  {
    heading: "6. Your Rights (POPIA)",
    body: "[PENDING APPROVED LEGAL COPY — right of access, correction, deletion, objection; how to exercise rights; contact details for information officer]",
  },
  {
    heading: "7. Cookies and Tracking",
    body: "[PENDING APPROVED LEGAL COPY — cookies and browser storage used (CSRF session cookie, referral attribution), purpose, opt-out mechanism]",
  },
  {
    heading: "8. Security",
    body: "[PENDING APPROVED LEGAL COPY — technical and organisational measures]",
  },
  {
    heading: "9. Changes to This Policy",
    body: "[PENDING APPROVED LEGAL COPY — how changes are communicated, version history]",
  },
  {
    heading: "10. Contact",
    body: "[PENDING APPROVED LEGAL COPY — information officer name, email address, physical address]",
  },
];

const hasUnresolvedPlaceholders = PRIVACY_SECTIONS.some((s) => s.body.startsWith("[PENDING"));

// Defensive check, not just a status flag: even if someone flips
// PRIVACY_CONTENT_STATUS to "APPROVED" without replacing every placeholder
// section, this still returns false — there is no code path that lets
// leftover placeholder text render as an approved policy.
export function isPrivacyContentApproved(): boolean {
  return PRIVACY_CONTENT_STATUS === "APPROVED" && !hasUnresolvedPlaceholders;
}
