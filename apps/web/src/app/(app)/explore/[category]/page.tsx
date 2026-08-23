import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategory, listCategories, listCreatorsByCategory, listServicesByCategory } from "@/lib/mock-data";
import { PageContainer } from "@/components/ui/PageContainer";
import { CategoryNav } from "@/components/ui/CategoryNav";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { CategoryView } from "@/components/explore/CategoryView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  return { title: category?.name ?? "Category" };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const [categories, services, creators] = await Promise.all([
    listCategories(),
    listServicesByCategory(slug),
    listCreatorsByCategory(slug),
  ]);

  return (
    <PageContainer>
      <div style={{ marginBottom: 24 }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            color: "var(--a-accent)",
            fontSize: 13,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            marginBottom: 8,
          }}
        >
          <CategoryIcon name={category.icon} size={16} />
          Category
        </div>
        <h1 style={{ fontSize: 26, marginBottom: 6 }}>{category.name}</h1>
        <p style={{ color: "var(--a-muted)", fontSize: 14.5 }}>{category.description}</p>
      </div>

      <div style={{ marginBottom: 24 }}>
        <CategoryNav categories={categories} activeSlug={category.slug} />
      </div>

      <CategoryView services={services} creators={creators} />
    </PageContainer>
  );
}
