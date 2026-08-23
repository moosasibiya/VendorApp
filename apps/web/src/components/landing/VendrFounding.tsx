"use client";

import { useEffect, useRef, useState } from "react";
import { fetchInsiderStats } from "@/lib/api";
import { useScrollReveal } from "./useScrollReveal";
import { useInViewOnce } from "./useInViewOnce";
import { useMagnetic } from "./useMagnetic";
import { VendrFoundingBar } from "./VendrFoundingBar";

const FOUNDING_TOTAL = 100;

type StatsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; foundingCount: number };

export function VendrFounding() {
  const countRef = useRef<HTMLSpanElement>(null);
  const eyebrowRef = useScrollReveal<HTMLSpanElement>();
  const headRef = useScrollReveal<HTMLHeadingElement>();
  const leadRef = useScrollReveal<HTMLParagraphElement>();
  const countWrapRef = useScrollReveal<HTMLDivElement>();
  const ctaRef = useScrollReveal<HTMLDivElement>();
  const ctaLinkRef = useRef<HTMLAnchorElement>(null);
  const [runwayWrapRef, runwayInView] = useInViewOnce<HTMLDivElement>(0.35);

  useMagnetic(ctaLinkRef, 5);

  const [stats, setStats] = useState<StatsState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    const load = () => {
      setStats({ status: "loading" });
      fetchInsiderStats()
        .then(({ foundingCount }) => {
          if (!cancelled) setStats({ status: "ready", foundingCount });
        })
        .catch(() => {
          if (!cancelled) setStats({ status: "error" });
        });
    };

    load();
    window.addEventListener("vendr:insider-signup", load);
    return () => {
      cancelled = true;
      window.removeEventListener("vendr:insider-signup", load);
    };
  }, []);

  // foundingCount is a distinct backend query (Insider Programme signups on
  // the creative/ARTIST track only) — not the same number as the public
  // total-waitlist count, and not derived from it. Founding status only
  // ever covers the first 100 of those, so clamp here as well: the "X / 100"
  // readout and the runway bar never show a number larger than the visual
  // it's paired with. This is the real count, just capped to what "founding"
  // means; it is not a fabricated figure.
  const claimed =
    stats.status === "ready" ? Math.min(FOUNDING_TOTAL, Math.max(0, stats.foundingCount)) : null;

  useEffect(() => {
    if (claimed === null || !runwayInView) return;
    const el = countRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = String(claimed);
      return;
    }

    const dur = 1800;
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.floor(claimed * ease));
      if (p < 1) raf = requestAnimationFrame(step);
      else el.textContent = String(claimed);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [claimed, runwayInView]);

  return (
    <section className="v-section v-founding" id="founding">
      <div className="v-container">
        <span className="v-eyebrow vendr-reveal" ref={eyebrowRef}>
          03 · Founding 100
        </span>

        <h2 className="vendr-reveal d1" ref={headRef}>
          The first 100 earn <span className="v-ital">founding</span> recognition.
        </h2>

        <p className="v-lead vendr-reveal d2" ref={leadRef}>
          Priority consideration. Insider recognition. Featured at launch.
        </p>

        {/* runwayWrapRef spans the number readout and the bar together —
            not just the bar — so its "has this scrolled into view" gate
            has enough height to reliably clear the intersection threshold.
            The bar alone is too short a target: a normal scroll position
            can leave a thin strip like that just under threshold and
            permanently freeze the count-up on a stale value. */}
        <div ref={runwayWrapRef}>
          {/* Always the same wrapper (ref target for useScrollReveal's
              one-shot IntersectionObserver) regardless of data state, so the
              reveal still fires correctly even if the section first renders
              in the error state and only succeeds later via retry. */}
          <div className="v-count vendr-reveal d2" ref={countWrapRef}>
            {stats.status === "error" ? (
              <p className="v-founding-status" role="status">
                Live count unavailable right now — your founding spot is still open.
              </p>
            ) : (
              <>
                {/* No aria-live here: the number updates every animation
                    frame during count-up, and VendrFoundingBar's own
                    role="status" caption below already announces the
                    settled "{claimed} of 100" value once, accessibly. */}
                <span className="v-got" ref={countRef}>
                  {stats.status === "loading" ? "—" : "0"}
                </span>
                <span className="v-tot"> / 100</span>
              </>
            )}
          </div>

          <VendrFoundingBar status={stats.status} claimed={claimed} />
        </div>

        <div className="vendr-reveal d3" ref={ctaRef} style={{ marginTop: 46 }}>
          <a
            ref={ctaLinkRef}
            href="#join"
            onClick={(e) => { e.preventDefault(); document.getElementById("join")?.scrollIntoView({ behavior: "smooth" }); }}
            className="v-btn v-btn-grad"
          >
            Claim your spot <span className="v-arr">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
