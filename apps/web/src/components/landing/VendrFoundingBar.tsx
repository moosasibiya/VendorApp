"use client";

import type { CSSProperties } from "react";

const TOTAL = 100;

type Status = "loading" | "error" | "ready";

type Props = {
  status: Status;
  /** Real claimed count, clamped to [0, 100]. Only meaningful when status is "ready". */
  claimed: number | null;
};

// "Founding Runway": a single horizontal progress track standing in for the
// old 100-node dot grid. Loading shows an indeterminate travelling beam,
// ready shows the real percentage, and error shows a calm static glow —
// never a fabricated number in either of the last two states.
export function VendrFoundingBar({ status, claimed }: Props) {
  const pct = status === "ready" && claimed !== null ? claimed : 0;
  const remaining = status === "ready" && claimed !== null ? TOTAL - claimed : null;

  const caption =
    status === "loading"
      ? "Checking live availability"
      : status === "ready" && claimed !== null
        ? `${claimed} of ${TOTAL} founding positions claimed`
        : null;

  return (
    <div className="v-runway-wrap">
      <div
        className={`v-runway v-runway-${status}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={TOTAL}
        aria-valuenow={status === "ready" ? pct : undefined}
        aria-label="Founding positions claimed"
      >
        <div
          className="v-runway-fill"
          style={status === "ready" ? ({ "--pct": `${pct}%` } as CSSProperties) : undefined}
        />
      </div>
      <div className="v-runway-labels" aria-hidden="true">
        <span>001</span>
        <span>100 founding positions</span>
      </div>
      {caption && (
        <p className="v-runway-caption" role="status">
          {caption}
          {remaining !== null && (
            <span className="v-runway-caption-sub">{remaining} positions remaining</span>
          )}
        </p>
      )}
    </div>
  );
}
