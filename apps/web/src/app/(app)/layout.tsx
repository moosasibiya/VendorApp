import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/mock-data";
import { SavedProvider } from "@/lib/saved-store";
import { AppHeader } from "@/components/app-shell/AppHeader";
import { DesktopNav } from "@/components/app-shell/DesktopNav";
import { MobileNav } from "@/components/app-shell/MobileNav";
import styles from "@/components/app-shell/AppShell.module.css";

// This route group is deliberately not linked from the (landing) funnel —
// see docs/ARCHIVE.md. It's the next phase of the product, reachable by
// direct URL for internal review while the site's public entry point stays
// the prelaunch waitlist. robots.ts disallows crawling it for the same
// reason.
export const metadata: Metadata = {
  title: {
    default: "Vendr",
    template: "%s | Vendr",
  },
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="vendr-app">
      <SavedProvider>
        <div className={styles.shell}>
          <DesktopNav user={user} />
          <div className={styles.main}>
            <AppHeader user={user} />
            <main className={styles.content}>{children}</main>
          </div>
          <MobileNav />
        </div>
      </SavedProvider>
    </div>
  );
}
