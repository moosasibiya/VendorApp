"use client";

import { useRunwaySnapshot } from "./runwayStore";

export function VendrNav() {
  const { scrolled } = useRunwaySnapshot();

  const scrollToJoin = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById("join")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className={`v-header${scrolled ? " scrolled" : ""}`} aria-label="Vendr navigation">
      {/* Width reads the shared --v-scroll CSS var directly (set by the
          runway progress driver in VendrLanding) instead of tracking scroll
          state in React, so this bar updates without triggering re-renders. */}
      <div className="v-progress" aria-hidden="true" />

      <a href="#top" className="v-logo">
        VENDR<span>.</span>STUDIO
      </a>

      <a href="#join" onClick={scrollToJoin} className="v-nav-cta">
        <span className="v-nav-dot" aria-hidden="true" />
        Join the Movement
      </a>
    </header>
  );
}
