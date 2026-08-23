import { SettingsToggleRow } from "@/components/settings/SettingsToggleRow";
import styles from "../settings.module.css";

export default function NotificationsSettingsPage() {
  return (
    <div className={styles.sectionCard}>
      <h2 className={styles.sectionTitle}>Notifications</h2>
      <p className={styles.sectionDescription}>Choose what Vendr keeps you posted about.</p>
      <SettingsToggleRow label="New messages" hint="Get notified when a creator replies" defaultOn />
      <SettingsToggleRow label="Booking updates" hint="Status changes on your bookings" defaultOn />
      <SettingsToggleRow label="Recommendations" hint="New services picked for you" />
      <SettingsToggleRow label="Product updates" hint="News about Vendr itself" />
    </div>
  );
}
