"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "vendr:intro-seen";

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

    const t = setTimeout(() => setRemoved(true), seenBefore ? 500 : 2500);
    return () => clearTimeout(t);
  }, []);

  if (removed) return null;

  return (
    <div className={`v-curtain${repeatVisit ? " v-curtain-quick" : ""}`} aria-hidden="true">
      <div className="v-curtain-bloom" />
    </div>
  );
}
