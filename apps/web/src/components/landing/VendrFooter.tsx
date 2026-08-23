import Link from "next/link";
import { getLaunchDate } from "@/lib/launch-date";

// Single source of truth with VendrTicker/VendrCountdown: no hardcoded date
// here, so this can never drift out of sync with the countdown's own TBA
// state (see lib/launch-date.ts for why there's intentionally no fallback
// date).
function launchLabel(): string {
  const date = getLaunchDate();
  if (!date) return "Coming soon";
  return date.toLocaleDateString("en-ZA", { day: "2-digit", month: "long", year: "numeric" });
}

export function VendrFooter() {
  return (
    <footer className="v-footer">
      <div className="v-container">
        <a href="#top" className="v-logo">
          VENDR<span>.</span>STUDIO
        </a>
        <p>For the creatives, by the creatives · Launching {launchLabel()}</p>
        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
          <Link
            href="/privacy"
            style={{ fontFamily: "Manrope, sans-serif", fontSize: 10, letterSpacing: ".28em", textTransform: "uppercase", color: "var(--v-muted-dim)", textDecoration: "none" }}
          >
            Privacy Policy
          </Link>
          <Link
            href="/terms"
            style={{ fontFamily: "Manrope, sans-serif", fontSize: 10, letterSpacing: ".28em", textTransform: "uppercase", color: "var(--v-muted-dim)", textDecoration: "none" }}
          >
            Waitlist Terms
          </Link>
        </div>
      </div>
    </footer>
  );
}
