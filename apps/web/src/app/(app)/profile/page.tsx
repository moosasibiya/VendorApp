import type { Metadata } from "next";
import Link from "next/link";
import { Heart, CalendarCheck, Settings, LogOut } from "lucide-react";
import { getCurrentUser, listBookings } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { SavedCountBadge } from "@/components/profile/SavedCountBadge";
import styles from "./profile.module.css";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const [user, bookings] = await Promise.all([getCurrentUser(), listBookings()]);

  return (
    <PageContainer>
      <div className={styles.headerCard}>
        <Avatar initials={user.initials} seed={user.seed} size={64} />
        <div className={styles.headerInfo}>
          <h1 className={styles.name}>{user.name}</h1>
          <p className={styles.email}>{user.email}</p>
          <span className={styles.accountTypeBadge}>{user.accountType}</span>
        </div>
      </div>

      <div className={styles.linkGrid}>
        <Link href="/saved" className={styles.linkCard}>
          <span className={styles.linkCardIcon}>
            <Heart size={18} aria-hidden="true" />
          </span>
          <div>
            <div className={styles.linkCardLabel}>Saved</div>
            <SavedCountBadge />
          </div>
        </Link>
        <Link href="/bookings" className={styles.linkCard}>
          <span className={styles.linkCardIcon}>
            <CalendarCheck size={18} aria-hidden="true" />
          </span>
          <div>
            <div className={styles.linkCardLabel}>Bookings</div>
            <span className={styles.linkCardMeta}>{bookings.length} total</span>
          </div>
        </Link>
        <Link href="/settings" className={styles.linkCard}>
          <span className={styles.linkCardIcon}>
            <Settings size={18} aria-hidden="true" />
          </span>
          <div>
            <div className={styles.linkCardLabel}>Settings</div>
            <span className={styles.linkCardMeta}>Account, privacy, security</span>
          </div>
        </Link>
      </div>

      {/* No auth session exists yet (see docs/ARCHIVE.md) — there's nothing
          to invalidate, so this just returns to the public site. */}
      <Button href="/" variant="outline">
        <LogOut size={15} aria-hidden="true" />
        Log out
      </Button>
    </PageContainer>
  );
}
