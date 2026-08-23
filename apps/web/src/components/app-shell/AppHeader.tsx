import Link from "next/link";
import type { CurrentUser } from "@/lib/mock-data";
import { Avatar } from "@/components/ui/Avatar";
import styles from "./AppShell.module.css";

export function AppHeader({ user }: { user: CurrentUser }) {
  return (
    <header className={styles.mobileHeader}>
      <Link href="/explore" className={styles.mobileLogo}>
        VENDR
      </Link>
      <Link href="/profile" className={styles.mobileHeaderProfile} aria-label="Open profile">
        <Avatar initials={user.initials} seed={user.seed} size={30} />
      </Link>
    </header>
  );
}
