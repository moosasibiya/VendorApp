"use client";

import { useEffect, useState } from "react";
import { getCountdownState, type CountdownState } from "@/lib/launch-date";
import { useScrollReveal } from "./useScrollReveal";

const UNITS = [
  { key: "d" as const, label: "Days" },
  { key: "h" as const, label: "Hours" },
  { key: "m" as const, label: "Minutes" },
  { key: "s" as const, label: "Seconds" },
];

export function VendrCountdown() {
  const [state, setState] = useState<CountdownState>({ status: "tba" });
  const eyebrowRef = useScrollReveal<HTMLSpanElement>();
  const clockRef = useScrollReveal<HTMLDivElement>();

  useEffect(() => {
    // Intentional: the real countdown depends on the client's clock and must
    // differ from the SSR placeholder, so it can only be computed here,
    // not during render (that would cause a hydration mismatch).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(getCountdownState());
    const id = setInterval(() => setState(getCountdownState()), 1000);
    return () => clearInterval(id);
  }, []);

  if (state.status !== "counting") {
    return (
      <section className="v-section v-center">
        <span className="v-eyebrow vendr-reveal" ref={eyebrowRef}>
          {state.status === "passed" ? "New date coming soon" : "Until the spotlight turns on"}
        </span>
        <div className="v-clock vendr-reveal d1" ref={clockRef}>
          <div className="v-unit">
            <div className="v-lbl">A new launch date is on its way — join the Insider list to hear first.</div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="v-section v-center">
      <span className="v-eyebrow vendr-reveal" ref={eyebrowRef}>
        Until the spotlight turns on
      </span>
      <div className="v-clock vendr-reveal d1" ref={clockRef}>
        {UNITS.map(({ key, label }) => (
          <div key={key} className="v-unit">
            <div className="v-num" style={{ fontVariantNumeric: "tabular-nums" }}>
              {state[key]}
            </div>
            <div className="v-lbl">{label}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
