"use client";

import { Heart } from "lucide-react";
import styles from "./ui.module.css";

export function SaveButton({
  saved,
  onToggle,
  label,
  size = 18,
}: {
  saved: boolean;
  onToggle: () => void;
  label: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
      className={`${styles.btn} ${styles.btnIcon} ${saved ? styles.btnIconActive : ""}`}
      aria-pressed={saved}
      aria-label={label}
    >
      <Heart size={size} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
