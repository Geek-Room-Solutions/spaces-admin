import "server-only";

import { notFound } from "next/navigation";

import { signInRedirect } from "@/lib/auth";
import type { Audience } from "@/lib/review-copy";
import type { ProgramCategory, ProgramMode, Program } from "@/types/program";

import { api, type Query } from "./client";
import { toDate, toDateOrNull } from "./dates";
import { isApiError } from "./errors";

/**
 * Reads behind the platform admin pages (docs/api/admin.md). The API re-checks access on every
 * call: a 401 (session gone since the page guard ran) goes back to sign-in, a 404 (not a
 * platform admin) is the original notFound().
 */
async function read<T>(path: string, next: string, query?: Query): Promise<T> {
  try {
    return await api<T>(path, { query });
  } catch (error) {
    if (isApiError(error) && error.status === 401) signInRedirect(next);
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }
}

export type ReviewCounts = { pending: number; changes: number };

export type AuditEntry = {
  id: string;
  actorId: string | null;
  actorEmail: string;
  action: string;
  target: string | null;
  detail: Record<string, unknown>;
  createdAt: Date;
};

type ApiAuditEntry = Omit<AuditEntry, "createdAt"> & { createdAt: string };

const toAuditEntry = (row: ApiAuditEntry): AuditEntry => ({
  ...row,
  detail: row.detail ?? {},
  createdAt: toDate(row.createdAt),
});

/** `GET /admin/nav`: the console frame (nav label and the Reviews badge). */
export function getAdminNav() {
  return read<{ superAdmin: boolean; counts: ReviewCounts }>("/api/v1/admin/nav", "/");
}

export type WaitingEvent = {
  id: string;
  title: string;
  organizationName: string;
  submittedAt: Date | null;
  banner: string;
};

export type PlatformOverview = {
  live: number;
  published: number;
  drafts: number;
  organizations: number;
  users: number;
  registrations: number;
  waiting: WaitingEvent[];
};

/** `GET /admin/overview`: review counts, platform totals and the latest audit entries. */
export async function getAdminOverview() {
  const data = await read<{
    superAdmin: boolean;
    counts: ReviewCounts;
    overview: Omit<PlatformOverview, "waiting"> & {
      waiting: (Omit<WaitingEvent, "submittedAt"> & { submittedAt: string | null })[];
    };
    activity: ApiAuditEntry[];
  }>("/api/v1/admin/overview", "/");
  return {
    superAdmin: data.superAdmin,
    counts: data.counts,
    overview: {
      ...data.overview,
      waiting: data.overview.waiting.map((e) => ({
        ...e,
        submittedAt: toDateOrNull(e.submittedAt),
      })),
    },
    activity: data.activity.map(toAuditEntry),
  };
}

/** `GET /admin/activity`: the newest 100 audit entries. */
export async function getAdminActivity() {
  const data = await read<{ rows: ApiAuditEntry[] }>("/api/v1/admin/activity", "/activity");
  return data.rows.map(toAuditEntry);
}

/** `GET /admin/admins`: super admins (from the environment) and admins added here. */
export async function getPlatformAdmins() {
  const data = await read<{
    superAdmin: boolean;
    supers: string[];
    admins: { email: string; createdAt: string; addedByName: string | null }[];
  }>("/api/v1/admin/admins", "/admins");
  return {
    superAdmin: data.superAdmin,
    supers: data.supers,
    admins: data.admins.map((a) => ({ ...a, createdAt: toDate(a.createdAt) })),
  };
}

export type ReviewTab = "pending" | "changes_requested" | "approved" | "rejected";

export type ReviewRequest = {
  audience: Audience[];
  expectedParticipants: number | null;
  message: string;
};

export type ReviewRow = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  status: "draft" | "published" | "archived";
  review: string;
  reviewRequest: ReviewRequest | null;
  reviewNote: string | null;
  reviewSubmittedAt: Date | null;
  reviewedAt: Date | null;
  startDate: Date;
  endDate: Date;
  mode: ProgramMode;
  categories: ProgramCategory[];
  organizationId: string;
  organizationName: string;
  submitterName: string | null;
  submitterEmail: string | null;
};

type ApiReviewRow = Omit<
  ReviewRow,
  "reviewSubmittedAt" | "reviewedAt" | "startDate" | "endDate"
> & {
  reviewSubmittedAt: string | null;
  reviewedAt: string | null;
  startDate: string;
  endDate: string;
};

/** `GET /admin/reviews?tab=`: the events in one review state, plus the tab counts. */
export async function getReviews(tab: ReviewTab) {
  const data = await read<{ tab: ReviewTab; counts: ReviewCounts; rows: ApiReviewRow[] }>(
    "/api/v1/admin/reviews",
    `/reviews?tab=${tab}`,
    { tab },
  );
  return {
    counts: data.counts,
    rows: data.rows.map(
      (r): ReviewRow => ({
        ...r,
        categories: r.categories ?? [],
        reviewSubmittedAt: toDateOrNull(r.reviewSubmittedAt),
        reviewedAt: toDateOrNull(r.reviewedAt),
        startDate: toDate(r.startDate),
        endDate: toDate(r.endDate),
      }),
    ),
  };
}

type Chip = { show: boolean; value: string; label: string };

/** What platform admins control on the builder site's homepage. */
export type HomepageConfig = {
  spotlight: { mode: "auto" | "manual"; hackathonId: string | null };
  teamsChip: Chip;
  prizeChip: Chip;
  featured: { mode: "auto" | "manual"; ids: string[]; count: number };
};

/** One slide of the hero spotlight, as the homepage resolves it. */
export type Spotlight = {
  program: Program;
  teamsChip: { value: string; label: string } | null;
  prizeChip: { value: string; label: string } | null;
};

/**
 * `GET /admin/homepage`: the stored config, the published programs (display order) and what the
 * automatic spotlight would show right now.
 */
export function getHomepageEditor() {
  return read<{
    config: HomepageConfig;
    programs: Program[];
    auto: { spotlights: Spotlight[]; spotlight?: Program | null };
  }>("/api/v1/admin/homepage", "/homepage");
}

export type CommunicationsRow = {
  id: string;
  organizationId: string;
  title: string;
  unread: number;
  replies: number;
};

/**
 * Reply counts per event, 100 per page (`loadAdminCommunications`). Owned by the communications
 * module: `GET /api/v1/admin/communications?offset=` → `{rows, hasMore}`. The original rows
 * were raw SQL (`organization_id`), so both spellings are accepted until that contract is final.
 * Null when the reply history can't be read (the original "unavailable" state).
 */
export async function getAdminCommunications(offset: number) {
  let data: {
    rows: (Omit<CommunicationsRow, "organizationId"> & {
      organizationId?: string;
      organization_id?: string;
    })[];
    hasMore: boolean;
  };
  try {
    data = await api("/api/v1/admin/communications", { query: { offset } });
  } catch (error) {
    if (isApiError(error) && error.status === 401) signInRedirect("/communications");
    if (isApiError(error) && error.status === 404) notFound();
    return null;
  }
  return {
    hasMore: data.hasMore,
    rows: data.rows.map(
      ({ organization_id, organizationId, ...row }): CommunicationsRow => ({
        ...row,
        organizationId: organizationId ?? organization_id ?? "",
      }),
    ),
  };
}

export type NewsletterList = {
  id: string;
  name: string;
  contacts: number;
  createdBy: string;
  createdAt: string;
};

/** `GET /admin/newsletter`: how many people get the newsletter, and the saved lists. */
export function getNewsletter() {
  return read<{ superAdmin: boolean; subscribers: number; lists?: NewsletterList[] }>(
    "/api/v1/admin/newsletter",
    "/newsletter",
  );
}

/** One newsletter send and how far it has got (`GET /admin/newsletter/sends`). */
export type NewsletterSend = {
  id: string;
  subject: string;
  createdAt: string;
  total: number;
  waiting: number;
  sent: number;
  delivered: number;
  bounced: number;
  complained: number;
  failed: number;
  skipped: number;
  cancelled: number;
  /** People who opened or clicked at least once (sends after tracking was turned on). */
  opened: number;
  clicked: number;
};

/** The latest newsletter sends, newest first. */
export function getNewsletterSends() {
  return read<{ sends: NewsletterSend[] }>("/api/v1/admin/newsletter/sends", "/newsletter");
}

/** One company approved for the job board (`GET /admin/jobs`). */
export type JobCompany = {
  id: string;
  name: string;
  ats: "greenhouse" | "lever" | "ashby";
  token: string;
  website: string;
  active: boolean;
  jobs: number;
  lastSynced: string | null;
  lastError: string;
};

/** The job board's approved companies and their feed health. */
export function getJobCompanies() {
  return read<{ companies: JobCompany[] }>("/api/v1/admin/jobs", "/jobs");
}
