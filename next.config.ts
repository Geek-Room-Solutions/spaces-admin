import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Every page is rendered per request, but the policy stays the builder site's: inline scripts
 * stay allowed for Next's bootstrap. It still blocks scripts and connections to other origins
 * (the API is reached only through this origin's /api proxy), plugins, framing and form posts
 * elsewhere.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Skipped for plain-http hosts such as a local production build.
  ...(process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://")
    ? ["upgrade-insecure-requests"]
    : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Belt and braces next to the robots metadata: nothing here is ever indexed.
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

/** A host next/image may optimise, from an absolute URL in the environment. */
function remote(value: string | undefined) {
  try {
    if (!value) return [];
    const url = new URL(value);
    return [
      { protocol: url.protocol.replace(":", "") as "http" | "https", hostname: url.hostname },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  // Saved newsletter lists are uploaded as CSV files of up to 10 MB.
  experimental: { serverActions: { bodySizeLimit: "11mb" } },
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    // Vercel Hobby allows 5,000 image transformations a month; images are already sized on CloudFront.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // OAuth profile pictures
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      // Uploads in the storage bucket, and banners bundled with the builder site (/images/…).
      ...remote(process.env.STORAGE_PUBLIC_URL),
      ...remote(process.env.NEXT_PUBLIC_SITE_URL),
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Uploaded PDFs can carry scripts: never let them run with this origin's privileges.
      {
        source: "/api/resumes/:path*",
        headers: [{ key: "Content-Security-Policy", value: "sandbox" }],
      },
    ];
  },
};

export default nextConfig;
