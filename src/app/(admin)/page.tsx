import {
  Activity,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ClipboardCheck,
  FilePen,
  LayoutTemplate,
  MessagesSquare,
  Radio,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Panel } from "@/components/console/ui";
import { BannerImage } from "@/components/ui/banner-image";
import { getAdminOverview } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { assetUrl } from "@/lib/site";
import { cn, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Overview" };

const ACTION_LABEL: Record<string, string> = {
  "admin.add": "Added an admin",
  "admin.remove": "Removed an admin",
  "event.submit": "Submitted for review",
  "event.withdraw": "Withdrew from review",
  "event.approve": "Approved",
  "event.request_changes": "Requested changes",
  "event.reject": "Rejected",
  "event.unlist": "Unlisted",
  "event.self_approve": "Published (admin)",
  "homepage.update": "Updated the homepage",
};

const ago = (d: Date, now: number) => {
  const minutes = Math.max(1, Math.round((now - d.getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
};

/** Landing page of the platform admin console: what needs doing, and how the platform is doing. */
export default async function AdminHome() {
  const { session } = await requirePlatformAdmin("/");
  const { superAdmin, counts, overview, activity } = await getAdminOverview();
  const now = Date.now();
  const firstName = session.user.name?.split(" ")[0] || "there";

  const stats: { label: string; value: number; icon: LucideIcon; href?: string; hot?: boolean }[] =
    [
      {
        label: "Waiting for review",
        value: counts.pending,
        icon: ClipboardCheck,
        href: "/reviews",
        hot: counts.pending > 0,
      },
      {
        label: "Changes requested",
        value: counts.changes,
        icon: FilePen,
        href: "/reviews?tab=changes_requested",
      },
      { label: "Live now", value: overview.live, icon: Radio },
      { label: "Published events", value: overview.published, icon: CalendarCheck2 },
      { label: "Organizations", value: overview.organizations, icon: Building2 },
      { label: "Users", value: overview.users, icon: Users },
    ];

  const links: { href: string; title: string; body: string; icon: LucideIcon }[] = [
    {
      href: "/reviews",
      title: "Reviews",
      body: "Approve, send back or reject hosted events.",
      icon: ClipboardCheck,
    },
    {
      href: "/homepage",
      title: "Homepage",
      body: "Spotlight event, chips and featured cards.",
      icon: LayoutTemplate,
    },
    {
      href: "/admins",
      title: superAdmin ? "Admins" : "Team",
      body: superAdmin ? "Add or remove platform admins." : "Who has platform admin access.",
      icon: ShieldCheck,
    },
    {
      href: "/activity",
      title: "Activity",
      body: "The audit trail of admin actions.",
      icon: Activity,
    },
    {
      href: "/communications",
      title: "Communications",
      body: "Reply history across every event.",
      icon: MessagesSquare,
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Greeting and the one thing that most needs doing. */}
      <section className="border-line bg-ink-2 relative isolate overflow-hidden rounded-xl border p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="bg-orange/15 pointer-events-none absolute -top-32 -left-24 -z-10 size-96 rounded-full blur-3xl"
        />
        <div className="bg-grid pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_right,black,transparent_70%)] opacity-30" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="text-subtle text-xs font-medium">Platform admin</p>
            <h1 className="text-paper mt-2 text-2xl leading-none font-semibold tracking-[-0.02em] tabular-nums">
              Hi {firstName}
            </h1>
            <p className="text-muted mt-3 flex flex-wrap items-center gap-2 text-sm">
              {session.user.email}
              <span className="border-line-strong text-paper inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs">
                <ShieldCheck className="text-orange size-3" />
                {superAdmin ? "Super admin" : "Admin"}
              </span>
            </p>
          </div>
          {counts.pending ? (
            <Link
              href="/reviews"
              className="bg-orange hover:bg-orange-deep inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              Review {counts.pending} {counts.pending === 1 ? "event" : "events"}
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <span className="border-success/30 bg-success-soft text-success inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
              <CheckCircle2 className="size-4" /> Nothing waiting for review
            </span>
          )}
        </div>
      </section>

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => {
          const body = (
            <>
              <span className="flex items-center justify-between">
                <span className="text-subtle text-xs font-medium">{s.label}</span>
                <s.icon className={cn("size-4", s.hot ? "text-orange" : "text-subtle")} />
              </span>
              <span
                className={cn(
                  "mt-3 block text-2xl font-semibold tracking-[-0.02em] tabular-nums",
                  s.hot ? "text-orange" : "text-paper",
                )}
              >
                {formatNumber(s.value)}
              </span>
            </>
          );
          const tile = cn(
            "border-line bg-ink-2 block h-full rounded-xl border p-4 transition-colors",
            s.hot && "border-orange/40",
          );
          return (
            <li key={s.label}>
              {s.href ? (
                <Link href={s.href} className={cn(tile, "hover:border-orange/50")}>
                  {body}
                </Link>
              ) : (
                <div className={tile}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Waiting for review"
          actions={
            <Link href="/reviews" className="text-orange text-xs">
              Open reviews
            </Link>
          }
        >
          {overview.waiting.length ? (
            <ul className="space-y-1">
              {overview.waiting.map((e) => (
                <li key={e.id}>
                  <Link
                    href="/reviews"
                    className="group hover:bg-ink-3 flex items-center gap-4 rounded-xl p-2 transition-colors"
                  >
                    <span className="border-line relative aspect-video w-24 shrink-0 overflow-hidden rounded-xl border">
                      <BannerImage src={assetUrl(e.banner)} sizes="96px" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-paper block truncate text-sm font-semibold">
                        {e.title}
                      </span>
                      <span className="text-subtle block truncate text-xs">
                        {e.organizationName}
                        {e.submittedAt ? ` · sent ${ago(e.submittedAt, now)}` : ""}
                      </span>
                    </span>
                    <ArrowRight className="text-subtle group-hover:text-orange size-4 shrink-0" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted flex items-center gap-2 text-sm">
              <CheckCircle2 className="text-success size-4" /> All caught up.
            </p>
          )}
        </Panel>

        <Panel
          title="Recent activity"
          actions={
            <Link href="/activity" className="text-orange text-xs">
              View all
            </Link>
          }
        >
          {activity.length ? (
            <ol className="border-line relative ml-1.5 space-y-4 border-l pl-5">
              {activity.map((a) => {
                const title = typeof a.detail.title === "string" ? a.detail.title : null;
                return (
                  <li key={a.id} className="relative">
                    <span className="bg-orange ring-ink-2 absolute top-1.5 -left-[25px] size-2 rounded-full ring-4" />
                    <p className="text-paper text-sm">
                      {ACTION_LABEL[a.action] ?? a.action}
                      {title ? <span className="text-muted"> · {title}</span> : null}
                    </p>
                    <p className="text-subtle text-xs">
                      {a.actorEmail} · {ago(a.createdAt, now)}
                    </p>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-muted text-sm">Nothing yet.</p>
          )}
        </Panel>
      </div>

      <section>
        <h2 className="text-subtle mb-3 text-xs font-medium">Manage</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="group border-line bg-ink-2 hover:border-orange/50 flex h-full flex-col rounded-xl border p-4 transition-colors"
              >
                <span className="bg-orange-soft text-orange grid size-9 place-items-center rounded-xl">
                  <l.icon className="size-4" />
                </span>
                <span className="text-paper mt-3 flex items-center justify-between text-sm font-semibold">
                  {l.title}
                  <ArrowRight className="text-subtle group-hover:text-orange size-4 transition-colors" />
                </span>
                <span className="text-muted mt-1 text-xs">{l.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
