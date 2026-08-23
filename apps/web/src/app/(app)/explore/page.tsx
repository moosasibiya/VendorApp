import type { Metadata } from "next";
import { listCategories, listFeaturedCreators, listServices } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { CategoryNav } from "@/components/ui/CategoryNav";
import { ExploreView } from "@/components/explore/ExploreView";

export const metadata: Metadata = { title: "Explore" };

export default async function ExplorePage() {
  const [categories, featuredCreators, services] = await Promise.all([
    listCategories(),
    listFeaturedCreators(4),
    listServices(),
  ]);

  return (
    <PageContainer>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>Discover creative talent</h1>
        <p style={{ color: "var(--a-muted)", fontSize: 14.5 }}>
          Browse verified photographers, filmmakers, designers and more — all in one place.
        </p>
      </div>

      <div style={{ marginBottom: 24 }}>
        <CategoryNav categories={categories} />
      </div>

      <ExploreView services={services} featuredCreators={featuredCreators} />
    </PageContainer>
  );
}
