/**
 * The builder site (public pages and the organizer console) runs on its own domain. Links that
 * the original admin area made relative to it are absolute here, built from
 * NEXT_PUBLIC_SITE_URL (inlined at build time, so it works in client components too).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");

/** An absolute link to `path` on the builder site. */
export function siteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Event banners are uploads (absolute CDN URLs, or `/uploads/…` served through the API proxy) or
 * files bundled with the builder site (`/images/…`), which this app doesn't ship.
 */
export function assetUrl(src: string) {
  return src.startsWith("/images/") ? siteUrl(src) : src;
}
