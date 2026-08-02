import { getLaunchDate } from "@/lib/launch-date";

// Same source of truth as VendrFooter/VendrCountdown — never a hardcoded
// date here, so this can't drift out of sync with the countdown's own TBA
// state (see lib/launch-date.ts for why there's intentionally no fallback
// date).
function launchLabel(): string {
  const date = getLaunchDate();
  if (!date) return "soon";
  return date.toLocaleDateString("en-ZA", { day: "2-digit", month: "long", year: "numeric" });
}

// Every item here is either a present-tense fact about Vendr today (the
// cities, the Insider Programme) or explicitly future-framed ("coming soon" /
// "on the way") for capabilities — verification, payment protection,
// structured bookings — that don't exist in the active product yet. Nothing
// claims escrow, contracts, or verification are live.
function items() {
  return [
    { text: "Johannesburg · Durban · Pretoria", em: "" },
    { text: "Built in", em: "South Africa" },
    { text: "Launching", em: launchLabel() },
    { text: "Creative verification,", em: "coming soon" },
    { text: "Safer payments,", em: "on the way" },
    { text: "Structured bookings,", em: "on the way" },
    { text: "Built to end", em: "ghosting" },
    { text: "For the creatives, by the", em: "creatives" },
  ] as const;
}

export function VendrTicker() {
  const ITEMS = items();
  return (
    <div className="v-marquee" aria-label="Vendr Studios highlights">
      <div className="v-track">
        <span>
          {ITEMS.map(({ text, em }, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 46 }}>
              {text}{em && <> <em>{em}</em></>}
              <span className="v-dot" aria-hidden="true" />
            </span>
          ))}
        </span>
        <span aria-hidden="true">
          {ITEMS.map(({ text, em }, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 46 }}>
              {text}{em && <> <em>{em}</em></>}
              <span className="v-dot" aria-hidden="true" />
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
