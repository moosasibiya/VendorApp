import { CATEGORIES } from "./categories";

export const CATEGORY_LOOKUP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((category) => [category.slug, category.name]),
);
