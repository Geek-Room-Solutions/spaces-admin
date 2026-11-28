const BASE = "http://same-origin.invalid";

/**
 * Only allow same-origin relative paths as post-auth redirects (prevents open redirects).
 * Resolving against a dummy origin catches tricks browsers normalise away, such as
 * `/\evil.com` or a tab/newline between the slashes.
 */
export function safeRedirect(value: string | null | undefined, fallback = "/") {
  if (!value || !value.startsWith("/") || /[\u0000-\u001F\\]/.test(value)) return fallback;
  try {
    const url = new URL(value, BASE);
    const path = `${url.pathname}${url.search}${url.hash}`;
    // `/..//evil.com` resolves to the path `//evil.com`, which is protocol-relative again.
    if (url.origin !== BASE || path.startsWith("//")) return fallback;
    return path;
  } catch {
    return fallback;
  }
}
