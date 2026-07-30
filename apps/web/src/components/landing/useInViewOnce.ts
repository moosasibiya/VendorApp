import { useEffect, useRef, useState } from "react";

// Like useScrollReveal, but returns a boolean instead of toggling a DOM
// class — for components that need the "has this entered view yet" moment
// as React state to gate a one-time entrance sequence (e.g. the founding
// grid's staggered reveal).
export function useInViewOnce<T extends HTMLElement = HTMLDivElement>(threshold = 0.3) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );

    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, inView] as const;
}
