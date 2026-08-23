import Link from "next/link";
import type { Booking } from "@/lib/mock-data";
import { gradientForSeed } from "@/lib/mock-data";
import { StatusBadge } from "@/components/ui/StatusBadge";
import styles from "@/components/ui/ui.module.css";

export function BookingListItem({ booking }: { booking: Booking }) {
  return (
    <Link href={`/bookings/${booking.id}`} className={styles.listItem}>
      <div className={styles.listItemMedia} style={{ background: gradientForSeed(booking.serviceSlug) }} />
      <div className={styles.listItemBody}>
        <span className={styles.listItemTitle}>{booking.serviceTitle}</span>
        <span className={styles.listItemMeta}>
          {booking.counterpartName} · {new Date(booking.date).toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" })}
        </span>
      </div>
      <div className={styles.listItemEnd}>
        <StatusBadge status={booking.status} />
        <span className={styles.listItemPrice}>R{booking.price.toLocaleString("en-ZA")}</span>
      </div>
    </Link>
  );
}
