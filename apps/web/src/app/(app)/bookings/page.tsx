import type { Metadata } from "next";
import { listBookings } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { BookingsView } from "@/components/bookings/BookingsView";

export const metadata: Metadata = { title: "Bookings" };

export default async function BookingsPage() {
  const bookings = await listBookings();

  return (
    <PageContainer>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Bookings</h1>
        <p style={{ color: "var(--a-muted)", fontSize: 14.5 }}>
          Everything you&apos;ve requested or booked, in one place.
        </p>
      </div>
      <BookingsView bookings={bookings} />
    </PageContainer>
  );
}
