import { SettingsToggleRow } from "@/components/settings/SettingsToggleRow";
import styles from "../settings.module.css";

export default function PrivacySettingsPage() {
  return (
    <div className={styles.sectionCard}>
      <h2 className={styles.sectionTitle}>Privacy</h2>
      <p className={styles.sectionDescription}>Control what other people on Vendr can see.</p>
      <SettingsToggleRow label="Show profile in search" hint="Let creators find your public profile" defaultOn />
      <SettingsToggleRow label="Show activity status" hint="Let creators see when you're active" />
      <SettingsToggleRow label="Personalised recommendations" hint="Use your activity to tailor Explore" defaultOn />
    </div>
  );
}
