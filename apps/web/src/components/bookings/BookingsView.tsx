"use client";

import { useState } from "react";
import { CalendarX } from "lucide-react";
import type { Booking, BookingStatus } from "@/lib/mock-data";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { BookingListItem } from "./BookingListItem";
import styles from "@/components/ui/ui.module.css";

const TABS: { value: BookingStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

export function BookingsView({ bookings }: { bookings: Booking[] }) {
  const [tab, setTab] = useState<BookingStatus>("active");
  const filtered = bookings.filter((booking) => booking.status === tab);

  return (
    <div>
      <div className={styles.tabRow} role="tablist" aria-label="Booking status">
        {TABS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={`${styles.tab} ${tab === item.value ? styles.tabActive : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarX}
          title={`No ${tab} bookings`}
          description="Bookings you make will show up here, organised by status."
          action={
            <Button href="/explore" variant="outline">
              Browse services
            </Button>
          }
        />
      ) : (
        <div>
          {filtered.map((booking) => (
            <BookingListItem key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}
