import { AlertTriangle } from "lucide-react";
import styles from "./ui.module.css";

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load this right now. Please try again.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={styles.stateBlock} role="alert">
      <span className={`${styles.stateIcon} ${styles.errorIcon}`}>
        <AlertTriangle size={22} aria-hidden="true" />
      </span>
      <p className={styles.stateTitle}>{title}</p>
      <p className={styles.stateDescription}>{description}</p>
      {action && <div className={styles.stateAction}>{action}</div>}
    </div>
  );
}
