import type { Category } from "@/lib/mock-data";
import { CategoryChip } from "./CategoryChip";
import styles from "./ui.module.css";

export function CategoryNav({ categories, activeSlug }: { categories: Category[]; activeSlug?: string }) {
  return (
    <div className={styles.chipRow}>
      <CategoryChip href="/explore" label="All" active={!activeSlug} />
      {categories.map((category) => (
        <CategoryChip
          key={category.slug}
          href={`/explore/${category.slug}`}
          label={category.name}
          icon={category.icon}
          active={activeSlug === category.slug}
        />
      ))}
    </div>
  );
}
