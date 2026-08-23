import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock } from "lucide-react";
import {
  getCategory,
  getConversationForCreator,
  getCreator,
  getService,
  gradientForSeed,
  listReviewsFor,
} from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { Avatar } from "@/components/ui/Avatar";
import { RatingStars } from "@/components/ui/RatingStars";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { ReviewList } from "@/components/reviews/ReviewList";
import { ServiceActions } from "@/components/services/ServiceActions";
import styles from "./service-detail.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getService(slug);
  return { title: service?.title ?? "Service" };
}

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await getService(slug);
  if (!service) notFound();

  const [creator, reviews, category] = await Promise.all([
    getCreator(service.creatorUsername),
    listReviewsFor("service", service.slug),
    getCategory(service.categorySlug),
  ]);
  const conversation = await getConversationForCreator(service.creatorUsername);
  const messageHref = conversation ? `/messages/${conversation.id}` : "/messages";
  const categoryName = category?.name ?? service.categorySlug;

  return (
    <PageContainer>
      <div className={styles.gallery}>
        {service.gallery.map((item) => (
          <div key={item.id} className={styles.galleryTile} style={{ background: gradientForSeed(item.seed) }} />
        ))}
      </div>

      <div className={styles.layout}>
        <div>
          <div className={styles.categoryBadge}>
            <CategoryIcon name={category?.icon ?? "Sparkles"} />
            {categoryName}
          </div>
          <h1 className={styles.title}>{service.title}</h1>

          {creator && (
            <Link href={`/creators/${creator.username}`} className={styles.creatorRow}>
              <Avatar initials={creator.initials} seed={creator.seed} size={36} />
              <div>
                <div className={styles.creatorRowName}>{creator.name}</div>
                <div className={styles.creatorRowMeta}>
                  <RatingStars rating={creator.rating} reviewCount={creator.reviewCount} />
                </div>
              </div>
            </Link>
          )}

          <p className={styles.body}>{service.description}</p>

          <h2 className={styles.blockTitle}>What&apos;s included</h2>
          <ul className={styles.deliverableList}>
            {service.deliverables.map((item) => (
              <li key={item} className={styles.deliverableItem}>
                <CheckCircle2 size={16} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          <h2 className={styles.blockTitle}>Reviews</h2>
          <ReviewList reviews={reviews} />
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.sidebarPriceRow}>
            <span className={styles.sidebarPrice}>
              R{service.priceFrom.toLocaleString("en-ZA")}
            </span>
            <RatingStars rating={service.rating} reviewCount={service.reviewCount} />
          </div>
          <div className={styles.sidebarMetaRow}>
            <Clock size={15} aria-hidden="true" />
            {service.deliveryTime}
          </div>
          <ServiceActions serviceSlug={service.slug} serviceTitle={service.title} messageHref={messageHref} />
        </aside>
      </div>
    </PageContainer>
  );
}
