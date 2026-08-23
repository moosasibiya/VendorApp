import type { Metadata } from "next";
import { listCreators, listServices } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { SavedView } from "@/components/saved/SavedView";

export const metadata: Metadata = { title: "Saved" };

export default async function SavedPage() {
  const [services, creators] = await Promise.all([listServices(), listCreators()]);

  return (
    <PageContainer>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Saved</h1>
        <p style={{ color: "var(--a-muted)", fontSize: 14.5 }}>
          Services and creators you&apos;ve bookmarked to come back to.
        </p>
      </div>
      <SavedView services={services} creators={creators} />
    </PageContainer>
  );
}
