import { Star } from "lucide-react";
import styles from "./ui.module.css";

export function RatingStars({ rating, reviewCount }: { rating: number; reviewCount?: number }) {
  return (
    <span className={styles.rating}>
      <Star size={14} aria-hidden="true" />
      {rating.toFixed(1)}
      {typeof reviewCount === "number" && (
        <span className={styles.ratingCount}>({reviewCount})</span>
      )}
    </span>
  );
}
