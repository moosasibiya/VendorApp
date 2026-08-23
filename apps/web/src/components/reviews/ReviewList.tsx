import type { Review } from "@/lib/mock-data";
import { RatingStars } from "@/components/ui/RatingStars";
import { EmptyState } from "@/components/ui/EmptyState";
import styles from "@/components/ui/ui.module.css";

export function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return <EmptyState title="No reviews yet" description="Reviews will show up here once bookings are completed." />;
  }

  return (
    <div className={styles.reviewList}>
      {reviews.map((review) => (
        <div key={review.id} className={styles.reviewCard}>
          <div className={styles.reviewHeader}>
            <span className={styles.reviewAuthor}>{review.author}</span>
            <span className={styles.reviewDate}>{review.date}</span>
          </div>
          <div style={{ marginBottom: 8 }}>
            <RatingStars rating={review.rating} />
          </div>
          <p className={styles.reviewComment}>{review.comment}</p>
        </div>
      ))}
    </div>
  );
}
