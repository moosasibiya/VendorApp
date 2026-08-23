// Content for the /privacy route. Legal substance here is owner-provided,
// authoritative copy — see the accuracy-pass notes below for the only two
// edits made to it (both narrow technical-fact corrections, not substance).
// Configurable identity values (entity name, contact emails) are read from
// lib/legal-config.ts, never hardcoded here.

import { getEntityLine, getPrivacyEmail } from "@/lib/legal-config";
import type { LegalSection } from "@/components/legal/LegalPageShell";

// Set once, when this copy actually goes live — matches the date this
// content was installed, not a placeholder.
export const PRIVACY_EFFECTIVE_DATE = "23 August 2026";

export function getPrivacyIntro(): string[] {
  return [
    'Vendr ("Vendr", "we", "us") is a South African creative-services marketplace currently in pre-launch. This policy explains what personal information we collect through the Vendr website and waitlist, how we use it, and your rights under the Protection of Personal Information Act, 2013 (POPIA).',
    getEntityLine(),
    `For anything privacy-related, contact ${getPrivacyEmail()}.`,
  ];
}

export function getPrivacySections(): LegalSection[] {
  const privacyEmail = getPrivacyEmail();

  return [
    {
      heading: "What we collect",
      body: [
        // Accuracy-pass edit #1: the provided copy said "your first name" —
        // the signup DTO requires both firstName and lastName
        // (apps/api/src/prelaunch/dto/create-insider.dto.ts). Corrected to
        // "first and last name" to match what the form actually collects.
        "When you join the waitlist we collect your first and last name, email address, phone number, whether you are joining as a client or a creative, an optional referral code if you arrived through an invite link, and — only if you tick the box — your marketing preference, together with the date and time you gave it.",
        // Accuracy-pass edit #2: added "and browser/device information" —
        // PrelaunchLead.userAgent is captured and stored on every signup
        // record alongside ipAddress (apps/api/prisma/schema.prisma), and
        // the original copy mentioned only IP address.
        "Automatically, our systems process your IP address and browser/device information for security and rate limiting, and our hosting infrastructure keeps standard server logs. We use no analytics, advertising, or tracking technologies on this site.",
      ],
    },
    {
      heading: "Why we collect it",
      body: [
        "We use your information to reserve and administer your place on the waitlist, including Founding 100 applications; to send you a welcome email and important service messages about the waitlist, the Founding 100 programme, and launch (these are service communications, not marketing); to credit referrals fairly under our referral rules; to keep the site secure and prevent abuse; and to comply with law.",
        "Your phone number is collected for operational contact only: booking communications, urgent schedule changes, creator verification, account recovery, and resolving operational issues. Providing a phone number is never treated as marketing consent.",
        "We send marketing updates only if you opt in, and you can withdraw that consent at any time without affecting your waitlist place.",
        "We collect the minimum we need and do not use your information for purposes unrelated to the above.",
      ],
    },
    {
      heading: "Cookies and local storage",
      body: [
        "We use a small number of strictly functional items and no tracking cookies: a security cookie that protects the signup form against request forgery; local storage of a referral code (kept for up to 30 days) so referrals are credited correctly; and local or session storage for basic site preferences, such as items you have saved in the app preview and whether you have already seen our intro animation. None of these identify you across other websites and none are used for advertising.",
      ],
    },
    {
      heading: "Who we share it with",
      body: [
        "We never sell personal information and we show no advertising. We share information only with service providers who help us run Vendr: Resend, which delivers our transactional email and receives your email address, first name, signup type, and referral or invite details; Upstash, which provides security rate-limiting infrastructure processing a key derived from your IP address; and Vercel, our hosting provider, which serves the site and keeps standard server logs. We may also share information with professional advisers or authorities where the law requires it.",
        "Some of these providers process data outside South Africa, including in the United States and the European Union. Where that happens, we use providers that commit to appropriate contractual and security safeguards, consistent with section 72 of POPIA.",
      ],
    },
    {
      heading: "How long we keep it",
      body: [
        `We keep waitlist information only while it serves the purpose you gave it to us for. If Vendr launches and you create an account, your details will be carried over. Waitlist records that are no longer needed — for example, if you choose not to create an account after launch, or you ask to be removed — are deleted. You can leave the waitlist at any time by emailing ${privacyEmail}.`,
      ],
    },
    {
      heading: "Your rights",
      body: [
        `Under POPIA you may ask us to confirm what personal information we hold about you, to access it, to correct it, or to delete it; you may object to processing; and you may withdraw marketing consent at any time. Email ${privacyEmail} and we will respond as soon as reasonably possible; we may need to verify your identity first. If you are unhappy with how we handle your information, you may lodge a complaint with the Information Regulator (South Africa) at https://inforegulator.org.za.`,
      ],
    },
    {
      heading: "Age",
      body: [
        `Vendr is intended for people aged 18 and older. We do not knowingly collect personal information from anyone under 18; if you believe we have, contact ${privacyEmail} and we will delete it.`,
      ],
    },
    {
      heading: "Security",
      body: [
        "We protect your information with encryption in transit, access controls, request-forgery protection, rate limiting, and by collecting as little as possible in the first place. No system is perfectly secure, but we design ours to reduce risk.",
      ],
    },
    {
      heading: "Changes to this policy",
      body: [
        "We will post any updates on this page and update the effective date above. If a change is material, we will notify the waitlist by email.",
      ],
    },
  ];
}
