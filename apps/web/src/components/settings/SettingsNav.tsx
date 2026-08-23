"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_SECTIONS } from "./settings-nav-items";
import styles from "@/app/(app)/settings/settings.module.css";

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Settings sections">
      {SETTINGS_SECTIONS.map((section) => {
        const isActive = pathname === section.href;
        const Icon = section.icon;
        return (
          <Link
            key={section.slug}
            href={section.href}
            className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon size={16} aria-hidden="true" />
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
