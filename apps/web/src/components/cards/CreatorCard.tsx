"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { Creator } from "@/lib/mock-data";
import { useSaved } from "@/lib/saved-store";
import { RatingStars } from "@/components/ui/RatingStars";
import { SaveButton } from "@/components/ui/SaveButton";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./cards.module.css";

export function CreatorCard({ creator }: { creator: Creator }) {
  const { isCreatorSaved, toggleSavedCreator } = useSaved();
  const saved = isCreatorSaved(creator.username);

  return (
    <Link href={`/creators/${creator.username}`} className={styles.creatorCard}>
      <div className={styles.creatorCardCover}>
        <Avatar initials={creator.initials} seed={creator.seed} size={72} />
      </div>
      <span className={styles.creatorCardName}>
        {creator.name}
        {creator.verified && <BadgeCheck size={15} className={styles.verifiedDot} aria-label="Verified" />}
      </span>
      <span className={styles.creatorCardMeta}>{creator.location}</span>
      <RatingStars rating={creator.rating} reviewCount={creator.reviewCount} />
      <SaveButton
        saved={saved}
        onToggle={() => toggleSavedCreator(creator.username)}
        label={saved ? `Remove ${creator.name} from saved` : `Save ${creator.name}`}
        size={16}
      />
    </Link>
  );
}
