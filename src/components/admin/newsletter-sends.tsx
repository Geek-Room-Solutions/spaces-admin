"use client";

import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { cancelNewsletterSendAction } from "@/app/(admin)/actions";

import { EmptyState, Panel } from "@/components/console/ui";
import type { NewsletterSend } from "@/lib/api/admin";
import { formatNumber } from "@/lib/utils";

const STATS: { key: keyof NewsletterSend; label: string; tone: string }[] = [
  { key: "delivered", label: "Delivered", tone: "text-emerald-500" },
  { key: "sent", label: "Sent", tone: "text-emerald-500" },
  { key: "waiting", label: "Waiting", tone: "text-amber-500" },
  { key: "bounced", label: "Bounced", tone: "text-red-500" },
  { key: "complained", label: "Marked spam", tone: "text-red-500" },
  { key: "failed", label: "Failed", tone: "text-red-500" },
  { key: "skipped", label: "Skipped", tone: "text-subtle" },
  { key: "cancelled", label: "Cancelled", tone: "text-subtle" },
];

/** "1,234 (31%)": a count and its share of delivered emails. */
function rate(n: number, delivered: number) {
  return delivered > 0
    ? `${formatNumber(n)} (${Math.round((n / delivered) * 100)}%)`
    : formatNumber(n);
}

/** Every recent send with a progress bar; refreshes itself while any is still sending. */
export function NewsletterSends({
  sends,
  superAdmin,
}: {
  sends: NewsletterSend[];
  superAdmin: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  async function cancel(s: NewsletterSend) {
    if (
      !window.confirm(
        `Cancel the ${formatNumber(s.waiting)} emails of "${s.subject}" that haven't gone out yet? Emails already sent stay sent.`,
      )
    )
      return;
    setBusy(s.id);
    const result = await cancelNewsletterSendAction(s.id);
    setBusy("");
    setNote(result.error ?? result.message ?? "Cancelled");
    router.refresh();
  }
  const sending = sends.some((s) => s.waiting > 0);
  // One refresh at a time: the next is scheduled only once fresh `sends` arrive, so slow
  // responses can't pile up refreshes.
  useEffect(() => {
    if (!sending) return;
    const timer = window.setTimeout(() => router.refresh(), 15_000);
    return () => window.clearTimeout(timer);
  }, [sending, sends, router]);

  return (
    <Panel
      title="Sent newsletters"
      description={
        sending
          ? "Still sending: this updates every 15 seconds."
          : "Who got each newsletter. Skipped people unsubscribed, said no or bounced before."
      }
    >
      {note ? <p className="text-paper mb-3 text-sm">{note}</p> : null}
      {sends.length === 0 ? (
        <EmptyState title="No newsletters sent yet">
          Sends from now on show their progress here.
        </EmptyState>
      ) : (
        <ul className="divide-line -my-2 divide-y">
          {sends.map((s) => {
            const queued = s.total - s.skipped - s.cancelled;
            const done = queued - s.waiting;
            const pct = queued > 0 ? Math.round((done / queued) * 100) : 100;
            return (
              <li key={s.id} className="space-y-3 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-paper truncate text-sm font-semibold">{s.subject}</p>
                    <p className="text-subtle text-xs">
                      {new Date(s.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · {formatNumber(s.total)} people · {formatNumber(queued)} queued
                    </p>
                  </div>
                  {superAdmin ? (
                    <div className="flex flex-wrap gap-2">
                      {s.waiting > 0 ? (
                        <button
                          type="button"
                          onClick={() => cancel(s)}
                          disabled={busy === s.id}
                          className="border-line-strong text-paper hover:bg-ink-3 inline-flex min-h-8 items-center rounded-lg border px-3 text-xs font-medium text-red-500 disabled:opacity-50"
                        >
                          {busy === s.id ? "Cancelling…" : "Cancel remaining"}
                        </button>
                      ) : null}
                      <a
                        href={`/newsletter/sends/${s.id}/export`}
                        download
                        className="border-line-strong bg-ink-2 text-paper hover:bg-ink-3 inline-flex min-h-8 items-center gap-2 rounded-lg border px-3 text-xs font-medium"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        Report (CSV)
                      </a>
                    </div>
                  ) : null}
                </div>
                <div>
                  <div
                    className="bg-ink-3 h-2 overflow-hidden rounded-full"
                    role="progressbar"
                    aria-label={`${s.subject}: ${pct}% processed`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="bg-orange h-full rounded-full transition-[width]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-subtle mt-1 text-xs">
                    {s.waiting > 0
                      ? `${pct}% processed · ${formatNumber(s.waiting)} still waiting`
                      : "Finished"}
                  </p>
                </div>
                <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
                  {STATS.filter((x) => (s[x.key] as number) > 0).map((x) => (
                    <div key={x.key} className="flex items-baseline gap-1.5">
                      <dt className="text-subtle">{x.label}</dt>
                      <dd className={`font-semibold tabular-nums ${x.tone}`}>
                        {formatNumber(s[x.key] as number)}
                      </dd>
                    </div>
                  ))}
                </dl>
                {s.opened > 0 || s.clicked > 0 ? (
                  <p className="text-xs">
                    <span className="text-subtle">Opened</span>{" "}
                    <span className="text-paper font-semibold tabular-nums">
                      {rate(s.opened, s.delivered)}
                    </span>
                    <span className="text-subtle"> · Clicked</span>{" "}
                    <span className="text-paper font-semibold tabular-nums">
                      {rate(s.clicked, s.delivered)}
                    </span>
                    <span className="text-subtle">
                      {" "}
                      · of delivered. Apple Mail counts as opened automatically, so clicks are the
                      surer signal.
                    </span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
