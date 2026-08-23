import { getCurrentUser } from "@/lib/mock-data";
import { SettingsRow } from "@/components/settings/SettingsRow";
import styles from "../settings.module.css";

export default async function AccountSettingsPage() {
  const user = await getCurrentUser();

  return (
    <div className={styles.sectionCard}>
      <h2 className={styles.sectionTitle}>Account</h2>
      <p className={styles.sectionDescription}>Your core login and account details.</p>
      <SettingsRow label="Email" value={user.email} />
      <SettingsRow label="Username" value={`@${user.username}`} />
      <SettingsRow label="Account type" value={user.accountType} hint="Client accounts can request bookings" />
      <SettingsRow label="Member since" value={user.memberSince} />
    </div>
  );
}
