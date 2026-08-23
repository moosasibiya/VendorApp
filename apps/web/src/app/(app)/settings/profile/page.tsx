import { getCurrentUser } from "@/lib/mock-data";
import { SettingsRow } from "@/components/settings/SettingsRow";
import styles from "../settings.module.css";

export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();

  return (
    <div className={styles.sectionCard}>
      <h2 className={styles.sectionTitle}>Profile</h2>
      <p className={styles.sectionDescription}>How your profile appears to creators and clients on Vendr.</p>
      <SettingsRow label="Display name" value={user.name} />
      <SettingsRow label="Location" value={user.location} />
      <SettingsRow label="Bio" value="Not set" hint="Shown on your public profile" />
    </div>
  );
}
