import { SettingsRow } from "@/components/settings/SettingsRow";
import { SettingsToggleRow } from "@/components/settings/SettingsToggleRow";
import styles from "../settings.module.css";

export default function SecuritySettingsPage() {
  return (
    <div className={styles.sectionCard}>
      <h2 className={styles.sectionTitle}>Security</h2>
      <p className={styles.sectionDescription}>Keep your account secure.</p>
      <SettingsRow label="Password" value="••••••••" hint="Last changed: not tracked yet" />
      <SettingsToggleRow label="Two-factor authentication" hint="Require a code at sign-in" />
      <SettingsRow label="Active sessions" value="1 device" />
    </div>
  );
}
