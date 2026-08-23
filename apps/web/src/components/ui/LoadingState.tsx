import styles from "./ui.module.css";

export function LoadingState({ rows = 3 }: { rows?: number }) {
  return (
    <div className={styles.loadingBlock} role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={styles.loadingRow} />
      ))}
    </div>
  );
}
