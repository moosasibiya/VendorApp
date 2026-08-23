import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { getPrivacyIntro, getPrivacySections, PRIVACY_EFFECTIVE_DATE } from "@/content/legal/privacy-content";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Vendr collects, uses, and protects your personal information.",
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      eyebrow="Legal · Privacy"
      title="Privacy Policy"
      effectiveDate={PRIVACY_EFFECTIVE_DATE}
      intro={getPrivacyIntro()}
      sections={getPrivacySections()}
    />
  );
}
