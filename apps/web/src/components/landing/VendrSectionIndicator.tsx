"use client";

import { RUNWAY_SECTIONS, useRunwaySnapshot } from "./runwayStore";

// Desktop/tablet-only 01–04 rail. Plain anchor links so section navigation
// keeps working with JS disabled (relies on the site-wide `scroll-behavior:
// smooth` already set in globals.css) — the active-state highlight is the
// only part that depends on the shared runway store.
export function VendrSectionIndicator() {
  const { activeIndex } = useRunwaySnapshot();

  return (
    <nav className="v-section-nav" aria-label="Page sections">
      {RUNWAY_SECTIONS.map((section, index) => (
        <a
          key={section.id}
          href={`#${section.id}`}
          aria-current={index === activeIndex ? "true" : undefined}
          aria-label={`Section ${section.number} — ${section.label}`}
        >
          <span aria-hidden="true">{section.number}</span>
        </a>
      ))}
    </nav>
  );
}
