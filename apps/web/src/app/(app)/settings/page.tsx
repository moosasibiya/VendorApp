import Link from "next/link";
import { SETTINGS_SECTIONS } from "@/components/settings/settings-nav-items";
import styles from "./settings.module.css";

export default function SettingsOverviewPage() {
  return (
    <div className={styles.overviewGrid}>
      {SETTINGS_SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <Link key={section.slug} href={section.href} className={styles.overviewCard}>
            <span className={styles.overviewCardIcon}>
              <Icon size={17} aria-hidden="true" />
            </span>
            <div>
              <div className={styles.overviewCardLabel}>{section.label}</div>
              <div className={styles.overviewCardDescription}>{section.description}</div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
