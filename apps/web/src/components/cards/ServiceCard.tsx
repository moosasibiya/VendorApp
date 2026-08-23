"use client";

import Link from "next/link";
import type { Service } from "@/lib/mock-data";
import { CATEGORY_LOOKUP, gradientForSeed } from "@/lib/mock-data";
import { useSaved } from "@/lib/saved-store";
import { RatingStars } from "@/components/ui/RatingStars";
import { SaveButton } from "@/components/ui/SaveButton";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./cards.module.css";

export function ServiceCard({
  service,
  creatorName,
  creatorSeed,
  creatorInitials,
}: {
  service: Service;
  creatorName: string;
  creatorSeed: string;
  creatorInitials: string;
}) {
  const { isServiceSaved, toggleSavedService } = useSaved();
  const saved = isServiceSaved(service.slug);
  const categoryName = CATEGORY_LOOKUP[service.categorySlug] ?? service.categorySlug;

  return (
    <Link href={`/services/${service.slug}`} className={styles.card}>
      <div className={styles.cardMedia} style={{ background: gradientForSeed(service.gallery[0]?.seed ?? service.slug) }}>
        {service.featured && <span className={styles.cardFeaturedBadge}>Featured</span>}
        <div className={styles.cardSaveButton}>
          <SaveButton
            saved={saved}
            onToggle={() => toggleSavedService(service.slug)}
            label={saved ? `Remove ${service.title} from saved` : `Save ${service.title}`}
          />
        </div>
      </div>
      <div className={styles.cardBody}>
        <span className={styles.cardCategory}>{categoryName}</span>
        <h3 className={styles.cardTitle}>{service.title}</h3>
        <div className={styles.cardCreator}>
          <Avatar initials={creatorInitials} seed={creatorSeed} size={20} />
          {creatorName}
        </div>
        <div className={styles.cardFooter}>
          <span className={styles.cardPrice}>
            From <strong>R{service.priceFrom.toLocaleString("en-ZA")}</strong>
          </span>
          <RatingStars rating={service.rating} reviewCount={service.reviewCount} />
        </div>
      </div>
    </Link>
  );
}
