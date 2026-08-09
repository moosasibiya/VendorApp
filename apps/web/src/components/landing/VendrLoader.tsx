"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";

const SESSION_KEY = "vendr:intro-seen";

// Nine runway lights, indexed by distance from the center one (0..4). The
// wave ignites from the outer edges inward — see --dist in globals.css.
const RUNWAY_LIGHTS = [4, 3, 2, 1, 0, 1, 2, 3, 4];

export function VendrLoader() {
  const [removed, setRemoved] = useState(false);
  // Undecided until the effect below runs (sessionStorage isn't available
  // during SSR), so the full-length curtain is the safe default and never
  // flashes a shorter one first.
  const [repeatVisit, setRepeatVisit] = useState(false);

  useEffect(() => {
    let seenBefore = false;
    try {
      seenBefore = sessionStorage.getItem(SESSION_KEY) === "1";
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // sessionStorage unavailable (private browsing, etc.) — treat every
      // load as a first visit rather than throwing.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRepeatVisit(seenBefore);

    const t = setTimeout(() => setRemoved(true), seenBefore ? 800 : 3600);
    return () => clearTimeout(t);
  }, []);

  if (removed) return null;

  return (
    <div className={`v-curtain${repeatVisit ? " v-curtain-quick" : ""}`} aria-hidden="true">
      <div className="v-curtain-stage">
        {/* Center-stage wordmark: a dedicated, larger reveal for the
            loading moment rather than a stand-in for the (smaller,
            top-left) nav logo — the curtain simply dissolves once it's
            held, letting the real header fade in underneath at its own
            position. */}
        <div className="v-curtain-mark-wrap">
          <span className="v-curtain-mark">
            VENDR<span>.</span>STUDIO
          </span>
        </div>
        {/* Runway lights ignite in a wave from the outer edges toward the
            center — the same "light gathering toward one point" idea used
            for the section-to-section runway elsewhere on the page — and
            that convergence point is where the wordmark above it resolves. */}
        <div className="v-curtain-runway">
          {RUNWAY_LIGHTS.map((dist, i) => (
            <i key={i} style={{ "--dist": dist } as CSSProperties} />
          ))}
        </div>
      </div>
    </div>
  );
}
