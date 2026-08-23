import type { Metadata } from "next";
import { PageContainer } from "@/components/ui/PageContainer";
import { SettingsNav } from "@/components/settings/SettingsNav";
import styles from "./settings.module.css";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 26 }}>Settings</h1>
      </div>
      <div className={styles.layout}>
        <SettingsNav />
        <div>{children}</div>
      </div>
    </PageContainer>
  );
}
