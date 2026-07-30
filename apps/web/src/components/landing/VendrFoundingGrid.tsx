"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";

const TOTAL = 100;

type Props = {
  /** Real claimed count, clamped to [0, 100]. null = unknown (loading/error) — renders every node dim, never a guessed count. */
  claimed: number | null;
  /** Plays the one-time entrance sequence once true. */
  reveal: boolean;
};

// Purely decorative — the accessible count lives in the text counter next to
// this grid, so the 100 nodes themselves are hidden from assistive tech
// rather than describing all 100 individually.
export function VendrFoundingGrid({ claimed, reveal }: Props) {
  const gridRef = useRef<HTMLDivElement>(null);

  // One shared pointer listener for the whole grid instead of 100 per-node
  // handlers: a single glow overlay tracks the cursor and brightens
  // whatever nodes sit underneath it via mix-blend-mode, so proximity
  // brightening costs one element, not a hundred.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: PointerEvent) => {
      const r = grid.getBoundingClientRect();
      grid.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
      grid.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
      grid.classList.add("v-grid-live");
    };
    const onLeave = () => grid.classList.remove("v-grid-live");

    grid.addEventListener("pointermove", onMove);
    grid.addEventListener("pointerleave", onLeave);
    return () => {
      grid.removeEventListener("pointermove", onMove);
      grid.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const clampedClaimed = claimed === null ? 0 : Math.min(TOTAL, Math.max(0, claimed));

  return (
    <div
      ref={gridRef}
      className={`v-fgrid${reveal ? " v-fgrid-in" : ""}${claimed === null ? " v-fgrid-pending" : ""}`}
      aria-hidden="true"
    >
      {Array.from({ length: TOTAL }, (_, i) => (
        <span
          key={i}
          className={`v-fnode${i < clampedClaimed ? " claimed" : ""}`}
          style={{ "--i": i } as CSSProperties}
        />
      ))}
    </div>
  );
}
