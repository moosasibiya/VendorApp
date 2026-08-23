import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import styles from "./ui.module.css";

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.stateBlock}>
      <span className={styles.stateIcon}>
        <Icon size={22} aria-hidden="true" />
      </span>
      <p className={styles.stateTitle}>{title}</p>
      {description && <p className={styles.stateDescription}>{description}</p>}
      {action && <div className={styles.stateAction}>{action}</div>}
    </div>
  );
}
