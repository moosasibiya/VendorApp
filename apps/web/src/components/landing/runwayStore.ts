"use client";

import { useSyncExternalStore } from "react";

/**
 * Single shared driver for scroll-linked landing-page state (which of the
 * four sections is active, whether the page has scrolled past the top).
 * Components read this instead of each attaching their own scroll listener,
 * so the whole page derives from one normalised progress value.
 */

export const RUNWAY_SECTIONS = [
  { id: "top", number: "01", label: "Opening" },
  { id: "promise", number: "02", label: "The promise" },
  { id: "founding", number: "03", label: "Founding 100" },
  { id: "join", number: "04", label: "Early access" },
] as const;

export type RunwaySnapshot = { activeIndex: number; scrolled: boolean };

const initialSnapshot: RunwaySnapshot = { activeIndex: 0, scrolled: false };
let snapshot: RunwaySnapshot = initialSnapshot;
const listeners = new Set<() => void>();

export function setRunwaySnapshot(next: RunwaySnapshot): void {
  if (
    next.activeIndex === snapshot.activeIndex &&
    next.scrolled === snapshot.scrolled
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((fn) => fn());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): RunwaySnapshot {
  return snapshot;
}

function getServerSnapshot(): RunwaySnapshot {
  return initialSnapshot;
}

export function useRunwaySnapshot(): RunwaySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
