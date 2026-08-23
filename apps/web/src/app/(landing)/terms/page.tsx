import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { getTermsIntro, getTermsSections, TERMS_EFFECTIVE_DATE } from "@/content/legal/terms-content";

export const metadata: Metadata = {
  title: "Waitlist Terms",
  description: "The terms that govern the Vendr website and pre-launch waitlist.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      eyebrow="Legal · Terms"
      title="Waitlist Terms"
      effectiveDate={TERMS_EFFECTIVE_DATE}
      intro={getTermsIntro()}
      sections={getTermsSections()}
    />
  );
}
