import styles from "@/app/(app)/settings/settings.module.css";

export function SettingsRow({
  label,
  hint,
  value,
}: {
  label: string;
  hint?: string;
  value: string;
}) {
  return (
    <div className={styles.row}>
      <div>
        <div className={styles.rowLabel}>{label}</div>
        {hint && <div className={styles.rowHint}>{hint}</div>}
      </div>
      <span className={styles.rowValue}>{value}</span>
    </div>
  );
}
