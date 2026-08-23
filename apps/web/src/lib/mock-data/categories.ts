import type { Category } from "./types";

export const CATEGORIES: Category[] = [
  {
    slug: "photography",
    name: "Photography",
    description: "Portrait, event, product and editorial photographers.",
    icon: "Camera",
  },
  {
    slug: "videography",
    name: "Videography",
    description: "Filmmakers and editors for brand, event and music work.",
    icon: "Video",
  },
  {
    slug: "graphic-design",
    name: "Graphic Design",
    description: "Branding, illustration and print design specialists.",
    icon: "PenTool",
  },
  {
    slug: "web-development",
    name: "Web Development",
    description: "Frontend, full-stack and no-code build specialists.",
    icon: "Code2",
  },
  {
    slug: "social-media",
    name: "Social Media",
    description: "Content strategy, management and community growth.",
    icon: "Megaphone",
  },
  {
    slug: "events",
    name: "Events",
    description: "Planners, coordinators and on-the-day production crews.",
    icon: "PartyPopper",
  },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}
