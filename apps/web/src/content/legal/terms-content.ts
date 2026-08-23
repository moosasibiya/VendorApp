// Content for the /terms route. Legal substance here is owner-provided,
// authoritative copy, installed verbatim — no accuracy-pass edits were made
// to this file (programme rules, rights, and liability wording are
// untouchable; nothing here is a system-behavior claim this session could
// verify or needed to correct). Configurable identity values (entity name,
// contact emails) are read from lib/legal-config.ts, never hardcoded here.

import { getEntityLine, getLegalEmail, getPrivacyEmail } from "@/lib/legal-config";
import type { LegalSection } from "@/components/legal/LegalPageShell";

// Set once, when this copy actually goes live — matches the date this
// content was installed, not a placeholder. Kept in sync with
// PRIVACY_EFFECTIVE_DATE by both being set in the same pass.
export const TERMS_EFFECTIVE_DATE = "23 August 2026";

export function getTermsIntro(): string[] {
  return [
    "These terms govern your use of the Vendr website and pre-launch waitlist, including applications to the Founding 100 programme. By joining the waitlist you agree to these terms and acknowledge our Privacy Policy. If you do not agree, please do not use the site.",
    getEntityLine(),
    `Questions about these terms: ${getLegalEmail()}.`,
  ];
}

export function getTermsSections(): LegalSection[] {
  const legalEmail = getLegalEmail();
  const privacyEmail = getPrivacyEmail();

  return [
    {
      heading: "1. What the waitlist is",
      body: [
        'Joining the waitlist registers your interest in Vendr and reserves your place in line. It does not guarantee access to the platform, any launch date, any particular features, or acceptance as a creative. Vendr is under active development: "coming soon" means exactly that, and features described before launch may change.',
      ],
    },
    {
      heading: "2. Eligibility and accurate information",
      body: [
        "You must be at least 18 years old to join. You agree to provide accurate information, to register only once, and to use the site lawfully. We may remove waitlist entries that are fraudulent, duplicated, abusive, or in breach of these terms.",
      ],
    },
    {
      heading: "3. The Founding 100",
      body: [
        "Creatives who apply are subject to manual review, which considers identity, portfolio quality and consistency, professionalism, and overall fit for the Vendr marketplace. Joining the waitlist is not acceptance. The first 100 accepted creatives become Founding Members and receive: a fixed 10% platform commission for their first six months; priority consideration for suitable booking opportunities; a permanent Founding Member badge; early access to new features; and the opportunity to influence product development through direct feedback. The mechanics of these benefits, including when the six-month period begins, are set out in the Founding Member terms provided at acceptance. Once 100 places are filled, applications remain open and later members join under standard platform terms.",
      ],
    },
    {
      heading: "4. Referrals",
      body: [
        "You may share your invite link or code. A referral becomes eligible for a reward only once the referred creative completes onboarding, is accepted, and completes their first paid booking on the platform after launch. Referral rewards are platform benefits, such as reduced commission or credits, not cash. Self-referrals, fake accounts, or manipulation of the programme void any associated rewards. We may modify or end the referral programme prospectively; rewards already earned will be honoured.",
      ],
    },
    {
      heading: "5. Communications",
      body: [
        "We will send you service emails about your waitlist place, the Founding 100 programme, and launch. Marketing emails are sent only if you opted in, and you can unsubscribe at any time.",
      ],
    },
    {
      heading: "6. Intellectual property",
      body: [
        "The content of this site belongs to Vendr or its licensors. You may view it for personal purposes; you may not scrape, copy, or reuse it without permission.",
      ],
    },
    {
      heading: "7. The site is provided as is",
      body: [
        "The waitlist is a free, pre-launch, informational service. To the maximum extent permitted by South African law, including the Consumer Protection Act, we do not warrant that the site will be uninterrupted or error-free, and we are not liable for indirect or consequential losses arising from use of the waitlist. Nothing in these terms excludes liability that cannot lawfully be excluded.",
      ],
    },
    {
      heading: "8. Changes to these terms",
      body: [
        "We may update these terms as Vendr develops. We will post updates here and, for material changes, notify the waitlist by email. Continued use of the site after changes take effect constitutes acceptance.",
      ],
    },
    {
      heading: "9. Governing law",
      body: [
        "These terms are governed by South African law, and South African courts have jurisdiction over any disputes.",
      ],
    },
    {
      heading: "10. Contact",
      body: [`Legal: ${legalEmail}. Privacy: ${privacyEmail}.`],
    },
  ];
}
