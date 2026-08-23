import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageCircle, ExternalLink } from "lucide-react";
import { getBooking, getConversationForCreator } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import styles from "./booking-detail.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}): Promise<Metadata> {
  const { bookingId } = await params;
  const booking = await getBooking(bookingId);
  return { title: booking ? `Booking · ${booking.serviceTitle}` : "Booking" };
}

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  const booking = await getBooking(bookingId);
  if (!booking) notFound();

  const conversation = await getConversationForCreator(booking.counterpartUsername);
  const messageHref = conversation ? `/messages/${conversation.id}` : "/messages";

  return (
    <PageContainer>
      <div className={styles.card}>
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.title}>{booking.serviceTitle}</h1>
            <span className={styles.bookingId}>Booking #{booking.id}</span>
          </div>
          <StatusBadge status={booking.status} />
        </div>

        <div className={styles.divider} />

        <div className={styles.detailGrid}>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Provider</span>
            <Link href={`/creators/${booking.counterpartUsername}`} className={styles.detailValueLink}>
              {booking.counterpartName}
            </Link>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Date</span>
            <span className={styles.detailValue}>
              {new Date(booking.date).toLocaleDateString("en-ZA", { day: "2-digit", month: "long", year: "numeric" })}
            </span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Price</span>
            <span className={styles.detailValue}>R{booking.price.toLocaleString("en-ZA")}</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Requested</span>
            <span className={styles.detailValue}>
              {new Date(booking.createdAt).toLocaleDateString("en-ZA", { day: "2-digit", month: "short", year: "numeric" })}
            </span>
          </div>
        </div>

        <span className={styles.detailLabel}>Notes</span>
        <p className={styles.notes} style={{ marginTop: 6 }}>
          {booking.notes}
        </p>

        <div className={styles.actions}>
          <Button href={`/services/${booking.serviceSlug}`} variant="outline">
            <ExternalLink size={15} aria-hidden="true" />
            View service
          </Button>
          <Button href={messageHref} variant="primary">
            <MessageCircle size={15} aria-hidden="true" />
            Message {booking.counterpartName.split(" ")[0]}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}
