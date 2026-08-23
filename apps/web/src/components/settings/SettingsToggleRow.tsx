"use client";

import { useState } from "react";
import styles from "@/app/(app)/settings/settings.module.css";

// Visual only — flips local state so the screen feels real to click
// through, but nothing is persisted. No settings backend exists yet (see
// Step 6 of the app-shell build); wiring this to a real preference is
// future work, not an architecture concern.
export function SettingsToggleRow({
  label,
  hint,
  defaultOn = false,
}: {
  label: string;
  hint?: string;
  defaultOn?: boolean;
}) {
  const [on, setOn] = useState(defaultOn);

  return (
    <div className={styles.row}>
      <div>
        <div className={styles.rowLabel}>{label}</div>
        {hint && <div className={styles.rowHint}>{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => setOn((v) => !v)}
        className={`${styles.toggle} ${on ? styles.toggleOn : ""}`}
      >
        <span className={styles.toggleKnob} />
      </button>
    </div>
  );
}
