"use client";

import { useEffect } from "react";

/**
 * Very small magnetic-pointer response for primary CTAs: the element eases
 * a few pixels toward the cursor while it's within range, and springs back
 * on leave. Fine-pointer desktop only; a no-op under reduced motion or on
 * touch devices (checked once per mount, matching the pattern used by the
 * other pointer-driven effects on this page).
 */
export function useMagnetic<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  strength = 6,
): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      el.style.setProperty("--mag-x", `${(x * strength).toFixed(1)}px`);
      el.style.setProperty("--mag-y", `${(y * strength).toFixed(1)}px`);
      el.style.setProperty("--btn-x", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--btn-y", `${((e.clientY - r.top) / r.height) * 100}%`);
      el.classList.add("v-magnetic-active");
    };

    const onLeave = () => {
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
      el.classList.remove("v-magnetic-active");
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [ref, strength]);
}
