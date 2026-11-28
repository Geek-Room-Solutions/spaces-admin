import { ArrowUpRight, Building2, CalendarDays, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ConsoleHeader, EmptyState, Field, Textarea } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getReviews, type ReviewTab } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatLongRange } from "@/lib/dates";
import { CATEGORY_LABELS } from "@/lib/programs";
import { AUDIENCE_LABEL } from "@/lib/review-copy";
import { consolePath } from "@/lib/routes";
import { siteUrl } from "@/lib/site";
import { cn, formatNumber } from "@/lib/utils";

import { decideReviewAction } from "../actions";

export const metadata: Metadata = { title: "Event reviews" };

const TABS: { id: ReviewTab; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "changes_requested", label: "Changes requested" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Not approved" },
];

const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requirePlatformAdmin("/reviews");
  const { tab: raw } = await searchParams;
  const tab = TABS.find((t) => t.id === raw)?.id ?? "pending";
  const { rows, counts } = await getReviews(tab);

  return (
    <div className="max-w-5xl space-y-6">
      <ConsoleHeader
        title="Event reviews"
        description="Hosted events are listed only after approval. Open the preview to see exactly what participants will see."
      />

      <nav aria-label="Review state" className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const n =
            t.id === "pending"
              ? counts.pending
              : t.id === "changes_requested"
                ? counts.changes
                : null;
          return (
            <Link
              key={t.id}
              href={`/reviews?tab=${t.id}`}
              aria-current={t.id === tab ? "page" : undefined}
              className={cn(
                "rounded-lg border px-3.5 py-1.5 text-sm transition-colors",
                t.id === tab
                  ? "border-orange bg-orange-soft text-paper"
                  : "border-line text-muted hover:text-paper",
              )}
            >
              {t.label}
              {n ? <span className="text-orange ml-1.5 font-mono text-xs">{n}</span> : null}
            </Link>
          );
        })}
      </nav>

      {rows.length ? (
        <ul className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="border-line bg-ink-2 rounded-xl border p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-paper text-lg font-semibold">{r.title}</p>
                  {r.tagline ? <p className="text-muted mt-0.5 text-sm">{r.tagline}</p> : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={siteUrl(`/preview/${r.id}`)}
                    target="_blank"
                    className="border-line-strong text-muted hover:text-paper inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"
                  >
                    Preview <ArrowUpRight className="size-3" />
                  </Link>
                  <Link
                    href={siteUrl(consolePath(r.organizationId, r.id))}
                    className="border-line-strong text-muted hover:text-paper inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"
                  >
                    Console <ArrowUpRight className="size-3" />
                  </Link>
                </div>
              </div>

              <ul className="text-muted mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
                <li className="inline-flex items-center gap-1.5">
                  <Building2 className="text-subtle size-3.5" /> {r.organizationName}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <CalendarDays className="text-subtle size-3.5" />
                  {formatLongRange(r.startDate.toISOString(), r.endDate.toISOString())} ·{" "}
                  <span className="capitalize">{r.mode}</span>
                </li>
                {r.reviewRequest?.expectedParticipants ? (
                  <li className="inline-flex items-center gap-1.5">
                    <Users className="text-subtle size-3.5" /> ~
                    {formatNumber(r.reviewRequest.expectedParticipants)} expected
                  </li>
                ) : null}
              </ul>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.categories.map((c) => (
                  <Badge key={c}>{CATEGORY_LABELS[c]}</Badge>
                ))}
                {r.reviewRequest?.audience.map((a) => (
                  <Badge key={a} tone="teal">
                    {AUDIENCE_LABEL[a] ?? a}
                  </Badge>
                ))}
              </div>

              {r.reviewRequest?.message ? (
                <div className="border-line bg-ink-3 mt-4 rounded-xl border p-4">
                  <p className="text-subtle text-xs">
                    From {r.submitterName ?? "the host"}
                    {r.submitterEmail ? ` (${r.submitterEmail})` : ""}
                    {r.reviewSubmittedAt ? ` · ${stamp.format(r.reviewSubmittedAt)}` : ""}
                  </p>
                  <p className="text-paper mt-1.5 text-sm whitespace-pre-line">
                    {r.reviewRequest.message}
                  </p>
                </div>
              ) : null}

              {r.reviewNote && tab !== "pending" ? (
                <p className="text-muted mt-3 text-sm">
                  <span className="text-subtle">Reviewer note: </span>
                  {r.reviewNote}
                </p>
              ) : null}

              <ActionForm
                action={decideReviewAction}
                hidden={{ hackathonId: r.id }}
                className="mt-5 space-y-3"
              >
                <Field
                  label="Note to the host"
                  htmlFor={`note-${r.id}`}
                  hint={
                    tab === "pending"
                      ? "Optional when approving; required to request changes or reject."
                      : tab === "rejected"
                        ? "Optional. The host is emailed that they can submit again."
                        : "Required. The host sees it in the console and by email."
                  }
                >
                  <Textarea id={`note-${r.id}`} name="note" rows={2} maxLength={1500} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {tab === "pending" ? (
                    <>
                      <SubmitButton name="decision" value="approve" variant="accent" size="sm">
                        Approve & list
                      </SubmitButton>
                      <SubmitButton
                        name="decision"
                        value="request_changes"
                        variant="ghost"
                        size="sm"
                      >
                        Request changes
                      </SubmitButton>
                      <SubmitButton name="decision" value="reject" variant="subtle" size="sm">
                        Reject
                      </SubmitButton>
                    </>
                  ) : null}
                  {tab === "approved" ? (
                    <>
                      <SubmitButton
                        name="decision"
                        value="request_changes"
                        variant="ghost"
                        size="sm"
                      >
                        Unlist & request changes
                      </SubmitButton>
                      <SubmitButton name="decision" value="unlist" variant="subtle" size="sm">
                        Unlist
                      </SubmitButton>
                    </>
                  ) : null}
                  {tab === "changes_requested" ? (
                    <SubmitButton name="decision" value="reject" variant="subtle" size="sm">
                      Reject
                    </SubmitButton>
                  ) : null}
                  {tab === "rejected" ? (
                    <SubmitButton
                      name="decision"
                      value="request_changes"
                      variant="accent"
                      size="sm"
                    >
                      Allow resubmission
                    </SubmitButton>
                  ) : null}
                </div>
              </ActionForm>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing here">
          <p>
            {tab === "pending"
              ? "No events are waiting for review."
              : "No events in this state right now."}
          </p>
        </EmptyState>
      )}
    </div>
  );
}
