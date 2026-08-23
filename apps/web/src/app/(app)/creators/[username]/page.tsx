import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Calendar, Clock, MapPin, Link2 } from "lucide-react";
import {
  getConversationForCreator,
  getCreator,
  gradientForSeed,
  listCategories,
  listReviewsFor,
  listServicesByCreator,
} from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { Avatar } from "@/components/ui/Avatar";
import { RatingStars } from "@/components/ui/RatingStars";
import { CategoryChip } from "@/components/ui/CategoryChip";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { ReviewList } from "@/components/reviews/ReviewList";
import { CreatorActions } from "@/components/creators/CreatorActions";
import uiStyles from "@/components/ui/ui.module.css";
import styles from "./creator-profile.module.css";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const creator = await getCreator(username);
  return { title: creator?.name ?? "Creator" };
}

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const creator = await getCreator(username);
  if (!creator) notFound();

  const [services, reviews, categories, conversation] = await Promise.all([
    listServicesByCreator(username),
    listReviewsFor("creator", username),
    listCategories(),
    getConversationForCreator(username),
  ]);
  const professions = categories.filter((category) => creator.categorySlugs.includes(category.slug));
  const messageHref = conversation ? `/messages/${conversation.id}` : "/messages";

  return (
    <PageContainer>
      <div className={styles.cover} style={{ background: gradientForSeed(`${creator.seed}-cover`) }} />

      <div className={styles.header}>
        <div className={styles.headerAvatar}>
          <Avatar initials={creator.initials} seed={creator.seed} size={88} />
        </div>
        <div className={styles.headerInfo}>
          <div className={styles.name}>
            {creator.name}
            {creator.verified && <BadgeCheck size={18} color="#57d2f7" aria-label="Verified" />}
          </div>
          <div className={styles.meta}>
            @{creator.username} · {creator.location}
          </div>
        </div>
        <div className={styles.headerActions}>
          <CreatorActions username={creator.username} name={creator.name} messageHref={messageHref} />
        </div>
      </div>

      <div className={styles.professionRow}>
        {professions.map((category) => (
          <CategoryChip key={category.slug} href={`/explore/${category.slug}`} label={category.name} icon={category.icon} />
        ))}
      </div>

      <p className={styles.bio}>{creator.bio}</p>

      <div className={styles.metaList}>
        <span className={styles.metaListItem}>
          <RatingStars rating={creator.rating} reviewCount={creator.reviewCount} />
        </span>
        <span className={styles.metaListItem}>
          <Clock size={14} aria-hidden="true" />
          {creator.responseTime}
        </span>
        <span className={styles.metaListItem}>
          <Calendar size={14} aria-hidden="true" />
          Member since {creator.memberSince}
        </span>
        <span className={styles.metaListItem}>
          <MapPin size={14} aria-hidden="true" />
          {creator.location}
        </span>
        {creator.socialLinks.map((link) => (
          <span key={link.label} className={styles.metaListItem}>
            <Link2 size={14} aria-hidden="true" />
            {link.label} · {link.handle}
          </span>
        ))}
      </div>

      <section className={uiStyles.section}>
        <SectionHeader title="Portfolio" />
        <div className={styles.portfolioGrid}>
          {creator.portfolio.map((item) => (
            <div
              key={item.id}
              className={styles.portfolioTile}
              style={{ background: gradientForSeed(item.seed) }}
              title={item.title}
            />
          ))}
        </div>
      </section>

      <section className={uiStyles.section}>
        <SectionHeader title="Services offered" subtitle={`${services.length} listed`} />
        <div className={uiStyles.serviceGrid}>
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              creatorName={creator.name}
              creatorSeed={creator.seed}
              creatorInitials={creator.initials}
            />
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Reviews" subtitle={`${creator.reviewCount} total`} />
        <ReviewList reviews={reviews} />
      </section>
    </PageContainer>
  );
}
