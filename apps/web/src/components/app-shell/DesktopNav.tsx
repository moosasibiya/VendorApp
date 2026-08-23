"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import type { CurrentUser } from "@/lib/mock-data";
import { Avatar } from "@/components/ui/Avatar";
import { NAV_ITEMS } from "./nav-items";
import styles from "./AppShell.module.css";

export function DesktopNav({ user }: { user: CurrentUser }) {
  const pathname = usePathname();

  return (
    <nav className={styles.desktopNav} aria-label="Primary">
      <Link href="/explore" className={styles.desktopLogo}>
        VENDR<span>.</span>
      </Link>

      <div className={styles.desktopNavList}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.desktopNavLink} ${isActive ? styles.desktopNavLinkActive : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className={styles.desktopNavSpacer} />

      <div className={styles.desktopProfileCard}>
        <Link href="/profile" style={{ display: "inline-flex" }} aria-label="Open profile">
          <Avatar initials={user.initials} seed={user.seed} size={34} />
        </Link>
        <div className={styles.desktopProfileInfo}>
          <span className={styles.desktopProfileName}>{user.name}</span>
          <span className={styles.desktopProfileMeta}>@{user.username}</span>
        </div>
        <Link href="/settings" className={styles.desktopSettingsLink} aria-label="Settings">
          <Settings size={16} aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
