import {
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Crown,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Search,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { ParticipantDialog } from "@/components/admin/participant-dialog";
import { ConsoleHeader, EmptyState } from "@/components/console/ui";
import { fieldClass } from "@/components/forms/field-class";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import {
  getParticipant,
  getParticipants,
  type ParticipantProfile,
  type ParticipantRole,
  type Participation,
} from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatLongRange } from "@/lib/dates";
import { consolePath } from "@/lib/routes";
import { siteUrl } from "@/lib/site";
import { cn, formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Participants" };

const ROLES: { id: ParticipantRole; label: string }[] = [
  { id: "student", label: "Students" },
  { id: "professional", label: "Professionals" },
  { id: "founder", label: "Founders" },
  { id: "other", label: "Other" },
];

const ROLE_LABEL: Record<ParticipantRole, string> = {
  student: "Student",
  professional: "Working professional",
  founder: "Founder",
  other: "Other",
};

const ROLE_TONE: Record<ParticipantRole, BadgeTone> = {
  student: "teal",
  professional: "orange",
  founder: "success",
  other: "neutral",
};

const GENDER_LABEL: Record<string, string> = {
  female: "Female",
  male: "Male",
  non_binary: "Non-binary",
  prefer_not: "Prefer not to say",
};

const REVIEW_LABEL: Record<string, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  waitlisted: "Waitlisted",
};

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

const stampFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

type Params = { q?: string; role?: ParticipantRole; page?: number; user?: string };

/** Keep only one value per key, as the API does; a repeated param counts as absent. */
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

function parseParams(raw: Record<string, string | string[] | undefined>): Params {
  const q = one(raw.q)?.trim().slice(0, 100) || undefined;
  const roleRaw = one(raw.role);
  const role = ROLES.find((r) => r.id === roleRaw)?.id;
  const pageRaw = one(raw.page);
  const page = pageRaw && /^\d{1,6}$/.test(pageRaw) && Number(pageRaw) > 1 ? Number(pageRaw) : 1;
  const userRaw = one(raw.user);
  const user = userRaw && userRaw.length <= 64 ? userRaw : undefined;
  return { q, role, page, user };
}

function href(p: Params) {
  const s = new URLSearchParams();
  if (p.q) s.set("q", p.q);
  if (p.role) s.set("role", p.role);
  if (p.page && p.page > 1) s.set("page", String(p.page));
  if (p.user) s.set("user", p.user);
  const qs = s.toString();
  return qs ? `/participants?${qs}` : "/participants";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "");
  return letters.toUpperCase() || "?";
}

function Avatar({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-ink-3 text-paper border-line grid shrink-0 place-items-center rounded-full border font-semibold",
        size === "lg" ? "size-14 text-lg" : "size-9 text-xs",
      )}
    >
      {initials(name)}
    </span>
  );
}

/** A tel: link only ever carries digits and a leading +. */
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** Profile links are user input: only http(s) URLs become links. */
function safeUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export default async function ParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePlatformAdmin("/participants");
  const params = parseParams(await searchParams);
  const [data, detail] = await Promise.all([
    getParticipants({ q: params.q, role: params.role, page: params.page }),
    params.user ? getParticipant(params.user) : Promise.resolve(undefined),
  ]);
  const current: Params = { q: params.q, role: params.role, page: data.page };
  const from = data.total ? (data.page - 1) * data.pageSize + 1 : 0;
  const to = Math.min(data.page * data.pageSize, data.total);

  return (
    <div className="max-w-6xl space-y-6">
      <ConsoleHeader
        title="Participants"
        description="Everyone who joined at least one event. Each team member is listed on their own. Contact details are private, so use them only to run events."
        actions={
          <span className="text-muted inline-flex items-center gap-1.5 text-sm">
            <Users className="text-subtle size-4" />
            <span className="text-paper font-mono">{formatNumber(data.all)}</span>
            {params.q ? "matching" : "in total"}
          </span>
        }
      />

      <div className="space-y-3">
        <form action="/participants" method="get" role="search" className="flex flex-wrap gap-2">
          {params.role ? <input type="hidden" name="role" value={params.role} /> : null}
          <label className="relative min-w-[260px] flex-1">
            <span className="sr-only">Search participants</span>
            <Search className="text-subtle pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <input
              type="search"
              name="q"
              defaultValue={params.q ?? ""}
              maxLength={100}
              autoComplete="off"
              placeholder="Search by name, email, phone, college or company"
              className={cn(fieldClass, "py-2.5 pl-9")}
            />
          </label>
          <button type="submit" className={buttonStyles({ variant: "accent", size: "md" })}>
            Search
          </button>
          {params.q ? (
            <Link
              href={href({ role: params.role })}
              className={buttonStyles({ variant: "ghost", size: "md" })}
            >
              Clear
            </Link>
          ) : null}
        </form>

        <nav aria-label="Role" className="flex flex-wrap gap-2">
          {[
            { id: undefined, label: "Everyone", n: data.all },
            ...ROLES.map((r) => ({ ...r, n: data.roles[r.id] ?? 0 })),
          ].map((r) => {
            const active = params.role === r.id;
            return (
              <Link
                key={r.id ?? "all"}
                href={href({ q: params.q, role: r.id })}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg border px-3.5 py-1.5 text-sm transition-colors",
                  active
                    ? "border-orange bg-orange-soft text-paper"
                    : "border-line text-muted hover:text-paper",
                )}
              >
                {r.label}
                <span
                  className={cn("ml-1.5 font-mono text-xs", active ? "text-orange" : "text-subtle")}
                >
                  {formatNumber(r.n)}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      {data.rows.length ? (
        <div className="border-line bg-ink-2 overflow-hidden rounded-xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-line text-subtle border-b text-xs">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Participant
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Phone
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    College / company
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Events
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Last joined
                  </th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {data.rows.map((r) => {
                  const open = href({ ...current, user: r.id });
                  return (
                    <tr
                      key={r.id}
                      className={cn(
                        "hover:bg-ink-3/60 transition-colors",
                        params.user === r.id && "bg-ink-3/60",
                      )}
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={open}
                          scroll={false}
                          className="group flex min-w-0 items-center gap-3"
                        >
                          <Avatar name={r.name} />
                          <span className="min-w-0">
                            <span className="text-paper group-hover:text-orange block truncate font-medium">
                              {r.name}
                            </span>
                            <span className="text-muted block truncate text-xs">{r.email}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="text-muted px-4 py-3 font-mono text-xs whitespace-nowrap">
                        {r.phone ? (
                          <a href={telHref(r.phone)} className="hover:text-paper">
                            {r.phone}
                          </a>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {r.role ? (
                          <Badge tone={ROLE_TONE[r.role]}>{ROLE_LABEL[r.role]}</Badge>
                        ) : (
                          <span className="text-subtle">—</span>
                        )}
                      </td>
                      <td className="text-muted max-w-[220px] px-4 py-3">
                        <span className="block truncate">{r.organisation ?? "—"}</span>
                        {r.city ? (
                          <span className="text-subtle block truncate text-xs">{r.city}</span>
                        ) : null}
                      </td>
                      <td className="text-paper px-4 py-3 text-right font-mono">{r.events}</td>
                      <td className="text-muted px-4 py-3 text-xs whitespace-nowrap">
                        {dateFmt.format(r.lastJoinedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <nav
            aria-label="Pages"
            className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3"
          >
            <p className="text-muted text-xs">
              Showing <span className="text-paper font-mono">{formatNumber(from)}</span>–
              <span className="text-paper font-mono">{formatNumber(to)}</span> of{" "}
              <span className="text-paper font-mono">{formatNumber(data.total)}</span>
            </p>
            <div className="flex items-center gap-2">
              <PageLink disabled={data.page <= 1} href={href({ ...current, page: data.page - 1 })}>
                <ChevronLeft className="size-4" /> Previous
              </PageLink>
              <span className="text-muted px-1 text-xs">
                Page <span className="text-paper font-mono">{data.page}</span> of{" "}
                <span className="text-paper font-mono">{data.pages}</span>
              </span>
              <PageLink
                disabled={data.page >= data.pages}
                href={href({ ...current, page: data.page + 1 })}
              >
                Next <ChevronRight className="size-4" />
              </PageLink>
            </div>
          </nav>
        </div>
      ) : (
        <EmptyState title={params.q || params.role ? "No one matches" : "No participants yet"}>
          <p>
            {params.q || params.role
              ? "Try a shorter search or another role."
              : "People show up here once they join an event."}
          </p>
        </EmptyState>
      )}

      {params.user ? (
        <ParticipantDialog
          closeHref={href(current)}
          title={detail ? detail.profile.name : "Participant"}
        >
          {detail ? (
            <ParticipantDetail profile={detail.profile} participations={detail.participations} />
          ) : (
            <div className="p-8">
              <EmptyState title="Participant not found">
                <p>They may have deleted their account or left every event.</p>
              </EmptyState>
            </div>
          )}
        </ParticipantDialog>
      ) : null}
    </div>
  );
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: ReactNode;
}) {
  const cls = buttonStyles({ variant: "ghost", size: "sm" });
  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(cls, "pointer-events-none opacity-40")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

function Info({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="text-subtle mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-subtle text-xs">{label}</p>
        <div className="text-paper mt-0.5 text-sm break-words">{children}</div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-line border-t px-6 py-5">
      <h3 className="text-subtle mb-4 text-xs font-medium tracking-wide uppercase">{title}</h3>
      {children}
    </section>
  );
}

function ParticipantDetail({
  profile: p,
  participations,
}: {
  profile: ParticipantProfile;
  participations: Participation[];
}) {
  // A profile without a role still says something through the latest registration.
  const latest = participations.find((e) => e.kind === "registration");
  const role = p.role ?? latest?.role ?? null;
  const organisation = p.organisation ?? latest?.organisation ?? null;
  const phone = p.phone ?? participations.find((e) => e.phone)?.phone ?? null;
  const isStudent = role === "student";
  const location = [p.city, p.country].filter(Boolean).join(", ");
  const links = [
    { label: "GitHub", url: safeUrl(p.githubUrl) },
    { label: "LinkedIn", url: safeUrl(p.linkedinUrl) },
    { label: "Portfolio", url: safeUrl(p.portfolioUrl) },
    { label: "X / Twitter", url: safeUrl(p.twitterUrl) },
  ].filter((l): l is { label: string; url: string } => Boolean(l.url));

  return (
    <div>
      <header className="flex items-start gap-4 px-6 pt-6 pr-14 pb-5">
        <Avatar name={p.name} size="lg" />
        <div className="min-w-0">
          <h2 className="text-paper text-xl font-semibold tracking-[-0.01em]">{p.name}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {role ? <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge> : null}
            <Badge>
              {participations.length} event{participations.length === 1 ? "" : "s"}
            </Badge>
            {p.emailVerified ? (
              <Badge tone="success">
                <BadgeCheck className="size-3" /> Verified email
              </Badge>
            ) : (
              <Badge>Email not verified</Badge>
            )}
          </div>
        </div>
      </header>

      <Section title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <Info icon={<Mail className="size-4" />} label="Email">
            <a href={`mailto:${p.email}`} className="hover:text-orange">
              {p.email}
            </a>
          </Info>
          <Info icon={<Phone className="size-4" />} label="Phone">
            {phone ? (
              <a href={telHref(phone)} className="hover:text-orange font-mono">
                {phone}
              </a>
            ) : (
              <span className="text-subtle">Not given</span>
            )}
          </Info>
        </div>
      </Section>

      <Section title={isStudent ? "Studies" : "Work"}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Info
            icon={
              isStudent ? <GraduationCap className="size-4" /> : <Building2 className="size-4" />
            }
            label={isStudent ? "College / university" : "Company / organisation"}
          >
            {organisation ?? <span className="text-subtle">Not given</span>}
          </Info>
          {isStudent ? (
            <>
              <Info icon={<FileText className="size-4" />} label="Degree">
                {p.degree ?? <span className="text-subtle">Not given</span>}
              </Info>
              <Info icon={<CalendarDays className="size-4" />} label="Graduation year">
                {p.graduationYear ?? latest?.graduationYear ?? (
                  <span className="text-subtle">Not given</span>
                )}
              </Info>
            </>
          ) : (
            <>
              <Info icon={<Briefcase className="size-4" />} label="Job title">
                {p.jobTitle ?? latest?.jobTitle ?? <span className="text-subtle">Not given</span>}
              </Info>
              <Info icon={<CalendarDays className="size-4" />} label="Experience">
                {(p.experienceYears ?? latest?.experienceYears) != null ? (
                  `${p.experienceYears ?? latest?.experienceYears} yr`
                ) : (
                  <span className="text-subtle">Not given</span>
                )}
              </Info>
            </>
          )}
          <Info icon={<MapPin className="size-4" />} label="Location">
            {location || <span className="text-subtle">Not given</span>}
          </Info>
        </div>
      </Section>

      <Section title="Profile">
        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-subtle text-xs">Gender</dt>
            <dd className="text-paper mt-0.5">
              {p.gender ? (
                (GENDER_LABEL[p.gender] ?? p.gender)
              ) : (
                <span className="text-subtle">Not given</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-subtle text-xs">On the platform since</dt>
            <dd className="text-paper mt-0.5">{dateFmt.format(p.joinedAt)}</dd>
          </div>
          <div>
            <dt className="text-subtle text-xs">Resume</dt>
            <dd className="text-paper mt-0.5">{p.hasResume ? "Uploaded" : "Not uploaded"}</dd>
          </div>
          <div>
            <dt className="text-subtle text-xs">Links</dt>
            <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
              {links.length ? (
                links.map((l) => (
                  <a
                    key={l.label}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="text-orange inline-flex items-center gap-0.5 hover:underline"
                  >
                    {l.label} <ArrowUpRight className="size-3" />
                  </a>
                ))
              ) : (
                <span className="text-subtle">None</span>
              )}
            </dd>
          </div>
        </dl>
        {p.skills.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {p.skills.slice(0, 30).map((s) => (
              <Badge key={s}>{s}</Badge>
            ))}
          </div>
        ) : null}
      </Section>

      <Section title={`Events (${participations.length})`}>
        {participations.length ? (
          <ul className="space-y-3">
            {participations.map((e) => (
              <EventCard key={`${e.kind}-${e.hackathonId}`} e={e} />
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">No events.</p>
        )}
      </Section>
    </div>
  );
}

function EventCard({ e }: { e: Participation }) {
  const withdrawn = e.status === "withdrawn";
  return (
    <li className="border-line bg-ink-2 rounded-xl border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-paper font-medium">{e.title}</p>
          <p className="text-muted mt-0.5 text-xs">
            {e.organizationName} ·{" "}
            {formatLongRange(e.startDate.toISOString(), e.endDate.toISOString())} ·{" "}
            <span className="capitalize">{e.mode}</span>
          </p>
        </div>
        <Link
          href={siteUrl(
            consolePath(e.organizationId, e.hackathonId, e.kind === "form" ? "" : "participants"),
          )}
          target="_blank"
          className="border-line-strong text-muted hover:text-paper inline-flex shrink-0 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs"
        >
          Console <ArrowUpRight className="size-3" />
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {e.kind === "form" ? <Badge tone="teal">Form response</Badge> : null}
        {withdrawn ? <Badge>Withdrawn</Badge> : null}
        {e.kind === "registration" && !withdrawn && e.review ? (
          <Badge
            tone={
              e.review === "approved" ? "success" : e.review === "rejected" ? "neutral" : "orange"
            }
          >
            {REVIEW_LABEL[e.review] ?? e.review}
          </Badge>
        ) : null}
        {e.checkedInAt ? (
          <Badge tone="success">Checked in {stampFmt.format(e.checkedInAt)}</Badge>
        ) : null}
        {e.role ? <Badge>{ROLE_LABEL[e.role]}</Badge> : null}
      </div>

      {e.kind === "registration" ? (
        <dl className="text-muted mt-3 grid gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-subtle">Team</dt>
            <dd className="text-paper mt-0.5 inline-flex items-center gap-1.5">
              {e.teamName ? (
                <>
                  {e.teamName}
                  {e.teamSize != null ? (
                    <span className="text-muted">· {e.teamSize} members</span>
                  ) : null}
                  {e.teamLeader ? (
                    <span className="text-orange inline-flex items-center gap-0.5">
                      <Crown className="size-3" /> Leader
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="text-subtle">No team</span>
              )}
            </dd>
          </div>
          {e.trackName ? (
            <div>
              <dt className="text-subtle">Track</dt>
              <dd className="text-paper mt-0.5">{e.trackName}</dd>
            </div>
          ) : null}
          {e.organisation ? (
            <div>
              <dt className="text-subtle">Organisation given</dt>
              <dd className="text-paper mt-0.5">{e.organisation}</dd>
            </div>
          ) : null}
          {e.phone ? (
            <div>
              <dt className="text-subtle">Phone given</dt>
              <dd className="text-paper mt-0.5 font-mono">{e.phone}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-subtle">Registered</dt>
            <dd className="text-paper mt-0.5">{dateFmt.format(e.joinedAt)}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-muted mt-3 text-xs">Submitted {dateFmt.format(e.joinedAt)}</p>
      )}
    </li>
  );
}
