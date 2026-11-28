import "server-only";

/**
 * Where the API lives and the secret that proves a request came from this web app.
 * Both are server-only: the browser always talks to its own origin (see middleware.ts).
 */
export function apiConfig() {
  const url = process.env.API_URL;
  if (!url) throw new Error("API_URL is not configured.");
  return { url: url.replace(/\/+$/, ""), edgeKey: process.env.EDGE_PROXY_SECRET ?? "" };
}
