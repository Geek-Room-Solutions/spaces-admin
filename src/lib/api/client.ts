import "server-only";

import { cookies, headers } from "next/headers";

import { apiConfig } from "./config";
import { ApiError } from "./errors";

export type Query = Record<string, string | number | boolean | null | undefined | string[]>;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  /** JSON-serialisable body, or FormData for uploads (sent as multipart). */
  body?: unknown;
  /** Next.js data cache options for public, cacheable reads. Defaults to no-store. */
  next?: { revalidate?: number | false; tags?: string[] };
  /**
   * Public reads: nothing of the visitor (cookie, IP, user agent) is forwarded, so the answer
   * can be cached and the page can stay static.
   */
  anonymous?: boolean;
};

function buildURL(base: string, path: string, query?: Query) {
  const url = new URL(base + path);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach((v) => url.searchParams.append(key, v));
    else url.searchParams.set(key, String(value));
  }
  return url;
}

/** The visitor's address as our edge saw it (Vercel sets x-real-ip / x-forwarded-for). */
function visitorIp(h: Headers) {
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
}

/**
 * Server-side call to the API on behalf of the current visitor: forwards their session
 * cookie, IP and request id, and authenticates this web server with the edge key.
 */
export async function apiRequest(path: string, options: RequestOptions = {}): Promise<Response> {
  const { url, edgeKey } = apiConfig();
  const out = new Headers({ Accept: "application/json" });
  if (edgeKey) out.set("X-GR-Edge-Key", edgeKey);

  // Public reads never touch the request: reading headers() or cookies() would opt
  // statically rendered (ISR) pages into dynamic rendering, and their answer is the same
  // for every visitor anyway.
  if (!options.anonymous) {
    const incoming = await headers();
    const ip = visitorIp(incoming);
    if (ip) out.set("X-GR-Client-IP", ip);
    const requestId = incoming.get("x-request-id") ?? incoming.get("x-vercel-id");
    if (requestId) out.set("X-Request-ID", requestId.slice(0, 64));
    const userAgent = incoming.get("user-agent");
    if (userAgent) out.set("User-Agent", userAgent);
    const cookie = (await cookies()).toString();
    if (cookie) out.set("Cookie", cookie);
  }

  let body: BodyInit | undefined;
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    out.set("Content-Type", "application/json");
    body = JSON.stringify(options.body);
  }

  return fetch(buildURL(url, path, options.query), {
    method: options.method ?? (body ? "POST" : "GET"),
    headers: out,
    body,
    redirect: "manual",
    ...(options.next ? { next: options.next } : { cache: "no-store" }),
  });
}

async function toError(response: Response) {
  try {
    const payload = (await response.json()) as {
      error?: { code?: string; message?: string; field?: string };
    };
    if (payload.error?.message)
      return new ApiError(
        response.status,
        payload.error.code ?? "error",
        payload.error.message,
        payload.error.field,
      );
  } catch {
    // Not JSON: fall through to a generic message.
  }
  return new ApiError(response.status, "error", "Something went wrong. Please try again.");
}

/** Calls the API and parses JSON, throwing ApiError for any non-2xx answer. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await apiRequest(path, options);
  if (!response.ok) throw await toError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
