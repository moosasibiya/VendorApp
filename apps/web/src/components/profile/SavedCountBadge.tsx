"use client";

import { useSaved } from "@/lib/saved-store";
import styles from "@/app/(app)/profile/profile.module.css";

export function SavedCountBadge() {
  const { savedServiceSlugs, savedCreatorUsernames } = useSaved();
  const count = savedServiceSlugs.length + savedCreatorUsernames.length;
  return <span className={styles.linkCardMeta}>{count} saved</span>;
}
