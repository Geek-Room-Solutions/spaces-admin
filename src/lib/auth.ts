import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { api } from "@/lib/api/client";
import { isApiError } from "@/lib/api/errors";
import { safeRedirect } from "@/lib/safe-redirect";

/** The fields of the API's `auth.User` this app reads. */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
};

/** `GET /api/v1/me/session` (memberships are ignored here). */
export type Session = {
  session: { id: string };
  user: SessionUser;
  isPlatformAdmin: boolean;
  isSuperAdmin: boolean;
};

/** Better Auth's cookie (`__Secure-` prefixed on HTTPS). */
const hasSessionCookie = (names: string[]) =>
  names.some(
    (name) => name === "better-auth.session_token" || name.endsWith("-better-auth.session_token"),
  );

/**
 * Request-scoped: the API resolves the opaque cookie to a verified, enrolled app user
 * (`GET /api/v1/me/session`), or null. Visitors without a session cookie skip the call.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const jar = await cookies();
  if (!hasSessionCookie(jar.getAll().map((c) => c.name))) return null;
  try {
    return await api<Session | null>("/api/v1/me/session");
  } catch (error) {
    if (isApiError(error) && error.status === 401) return null;
    throw error;
  }
});

/** Sends visitors without a session to sign in, coming back to `redirectTo` afterwards. */
export function signInRedirect(redirectTo: string): never {
  redirect(`/auth?redirect=${encodeURIComponent(safeRedirect(redirectTo))}`);
}

export async function requireSession(redirectTo: string) {
  const session = await getSession();
  if (!session) signInRedirect(redirectTo);
  return session;
}

/**
 * Page guard for the whole console: signed out → sign in; signed in but not a platform admin →
 * 404, so the console's existence isn't revealed. The API re-checks every read and action.
 */
export async function requirePlatformAdmin(next = "/") {
  const session = await requireSession(next);
  if (!session.isPlatformAdmin) notFound();
  return { session, superAdmin: session.isSuperAdmin };
}
