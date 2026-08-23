import { gradientForSeed } from "@/lib/mock-data";
import styles from "./ui.module.css";

export function Avatar({
  initials,
  seed,
  size = 40,
}: {
  initials: string;
  seed: string;
  size?: number;
}) {
  return (
    <span
      className={styles.avatar}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, size * 0.36),
        background: gradientForSeed(seed),
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
