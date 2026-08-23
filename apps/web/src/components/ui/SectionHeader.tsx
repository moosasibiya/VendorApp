import styles from "./ui.module.css";

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.sectionHeader}>
      <div className={styles.sectionHeaderTitles}>
        <h2 className={styles.sectionHeaderTitle}>{title}</h2>
        {subtitle && <p className={styles.sectionHeaderSubtitle}>{subtitle}</p>}
      </div>
      {action && <div className={styles.sectionHeaderAction}>{action}</div>}
    </div>
  );
}
