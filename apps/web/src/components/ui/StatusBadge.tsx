import type { BookingStatus } from "@/lib/mock-data";
import styles from "./ui.module.css";

const LABELS: Record<BookingStatus, string> = {
  active: "Active",
  pending: "Pending",
  completed: "Completed",
  cancelled: "Cancelled",
};

const CLASS_NAMES: Record<BookingStatus, string> = {
  active: styles.statusActive,
  pending: styles.statusPending,
  completed: styles.statusCompleted,
  cancelled: styles.statusCancelled,
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`${styles.statusBadge} ${CLASS_NAMES[status]}`}>{LABELS[status]}</span>;
}
