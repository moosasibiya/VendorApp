import type { NextConfig } from "next";
import path from "node:path";

function getApiOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://localhost:4000";
  }
}

// Report-only for now: logs violations without blocking anything, so we can see
// real traffic before switching to Content-Security-Policy and risking breakage.
// Graduate this to an enforcing header once a few days of report data (or manual
// QA of every page) confirms nothing legitimate is being flagged.
//
// 'unsafe-inline' is included for script-src/style-src because Next.js injects
// inline hydration data and this app uses plenty of inline style={{...}} (e.g.
// the cursor-follow and WebGL hero effects) — tightening those to nonces/hashes
// is follow-up work, not something to attempt blind in the same pass as turning
// this on.
function buildCsp(): string {
  const apiOrigin = getApiOrigin();
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'", "data:"],
    "connect-src": ["'self'", apiOrigin],
    "frame-ancestors": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "object-src": ["'none'"],
  };
  return Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(" ")}`)
    .join("; ");
}

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy-Report-Only", value: buildCsp() },
];

const nextConfig: NextConfig = {
  env: {
    DEV_PREVIEW_MODE: process.env.DEV_PREVIEW_MODE,
  },
  turbopack: {
    root: path.resolve(process.cwd(), "../.."),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/bookings",
        destination: "/projects",
        permanent: false,
      },
      {
        source: "/bookings/new",
        destination: "/projects/new",
        permanent: false,
      },
      {
        source: "/bookings/:id",
        destination: "/projects/:id",
        permanent: false,
      },
      {
        source: "/artists",
        destination: "/explore",
        permanent: false,
      },
      {
        source: "/artists/:slug",
        destination: "/creatives/:slug",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
