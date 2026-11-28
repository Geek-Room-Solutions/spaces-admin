import { NextResponse, type NextRequest } from "next/server";

/**
 * Same-origin gateway to the API. The browser only ever talks to this site, so session
 * cookies stay first-party and host-only (the admin domain gets its own session); requests
 * under these prefixes (Better Auth's /api/auth/* above all) are forwarded to the API with this
 * web server's edge key and the visitor's IP (which the API trusts only alongside a valid key,
 * for rate limits). Authorization itself lives in the API.
 */
const PROXIED = ["/api/"];
/**
 * Development without S3: the API stores and serves uploaded images itself at /uploads/*
 * (the URLs the old app wrote to public/uploads). In production images come from the CDN.
 */
const DEV_PROXIED = process.env.NODE_ENV === "development" ? ["/uploads/"] : [];

export default function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const prefixes = [...PROXIED, ...DEV_PROXIED];
  if (
    !prefixes.some(
      (prefix) => pathname === prefix.replace(/\/$/, "") || pathname.startsWith(prefix),
    )
  )
    return NextResponse.next();

  const api = process.env.API_URL;
  if (!api)
    return NextResponse.json(
      { error: { code: "unavailable", message: "Service unavailable." } },
      { status: 503 },
    );

  const headers = new Headers(request.headers);
  // Never let a browser supply these; only this server sets them.
  headers.delete("x-gr-edge-key");
  headers.delete("x-gr-client-ip");
  const key = process.env.EDGE_PROXY_SECRET;
  if (key) headers.set("x-gr-edge-key", key);
  const ip =
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) headers.set("x-gr-client-ip", ip);

  return NextResponse.rewrite(new URL(pathname + search, api), { request: { headers } });
}

export const config = {
  matcher: ["/api/:path*", "/uploads/:path*"],
};
