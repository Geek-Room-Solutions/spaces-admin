import type { Metadata } from "next";

import { ConsoleHeader, EmptyState, Panel } from "@/components/console/ui";
import { getAdminActivity } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Activity" };

const LABEL: Record<string, string> = {
  "admin.add": "Added admin",
  "admin.remove": "Removed admin",
  "event.submit": "Submitted event for review",
  "event.withdraw": "Withdrew event from review",
  "event.approve": "Approved event",
  "event.request_changes": "Requested changes",
  "event.reject": "Rejected event",
  "event.unlist": "Unlisted event",
  "event.self_approve": "Published own event (admin)",
  "homepage.update": "Updated homepage",
};

const stamp = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/** The platform audit trail, newest first. */
export default async function ActivityPage() {
  await requirePlatformAdmin("/activity");
  const rows = await getAdminActivity();

  return (
    <div className="max-w-4xl space-y-6">
      <ConsoleHeader
        title="Activity"
        description="Every admin change, review decision and homepage edit, newest first."
      />
      {rows.length ? (
        <Panel>
          <ul className="divide-line divide-y">
            {rows.map((r) => {
              const title = typeof r.detail.title === "string" ? r.detail.title : null;
              const note = typeof r.detail.note === "string" ? r.detail.note : null;
              return (
                <li key={r.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-paper text-sm">
                      <span className="font-medium">{LABEL[r.action] ?? r.action}</span>
                      {title ? <span className="text-muted"> · {title}</span> : null}
                      {!title && r.target && r.action.startsWith("admin.") ? (
                        <span className="text-muted"> · {r.target}</span>
                      ) : null}
                    </p>
                    <time
                      className="text-subtle font-mono text-[11px]"
                      dateTime={r.createdAt.toISOString()}
                    >
                      {stamp.format(r.createdAt)}
                    </time>
                  </div>
                  <p className="text-subtle mt-0.5 text-xs">by {r.actorEmail}</p>
                  {note ? (
                    <p className="text-muted mt-1.5 text-xs whitespace-pre-line">“{note}”</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Panel>
      ) : (
        <EmptyState title="Nothing yet">
          <p>Admin changes and review decisions will show up here.</p>
        </EmptyState>
      )}
    </div>
  );
}
