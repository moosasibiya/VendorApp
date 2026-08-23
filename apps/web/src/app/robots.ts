import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? "https://vendr.studio").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // The app shell (explore/services/creators/saved/messages/bookings/
      // profile/settings) isn't linked anywhere on the live site yet — see
      // docs/ARCHIVE.md. Keep it out of search results until it's actually
      // launched, even though it's reachable by direct URL for preview.
      disallow: [
        "/explore",
        "/explore/*",
        "/services/*",
        "/creators/*",
        "/saved",
        "/messages",
        "/messages/*",
        "/bookings",
        "/bookings/*",
        "/profile",
        "/settings",
        "/settings/*",
      ],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
