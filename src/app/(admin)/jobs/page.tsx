import { AlertTriangle, ArrowUpRight, RefreshCw } from "lucide-react";
import type { Metadata } from "next";

import { ConsoleHeader, Field, Input, Panel, Select } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getJobCompanies } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";

import {
  addJobCompanyAction,
  removeJobCompanyAction,
  setJobCompanyActiveAction,
  syncJobsAction,
} from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Jobs" };

const FEEDS = { greenhouse: "Greenhouse", lever: "Lever", ashby: "Ashby" } as const;
const timeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export default async function JobsAdminPage() {
  await requirePlatformAdmin("/jobs");
  const { companies } = await getJobCompanies();
  const live = companies.filter((c) => c.active).reduce((n, c) => n + c.jobs, 0);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://spaces.geekroom.co.in";

  return (
    <div className="max-w-5xl space-y-6">
      <ConsoleHeader
        title="Job board"
        description={
          <>
            <strong className="text-paper">{live}</strong> roles on the board from{" "}
            {companies.filter((c) => c.active).length} companies. Only roles in India or remote
            worldwide, in tech, product, design, data, devrel, marketing and solutions are kept.
            Refreshed every 6 hours; closed roles drop off on their own.
          </>
        }
        actions={
          <>
            <a
              href={`${site}/jobs`}
              target="_blank"
              rel="noreferrer"
              className="border-line-strong bg-ink-2 text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-2 rounded-lg border px-4 text-sm font-medium"
            >
              Open the board <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
            <ActionForm action={syncJobsAction} inlineStatus>
              <SubmitButton variant="accent" size="sm">
                <RefreshCw className="size-4" aria-hidden="true" /> Refresh now
              </SubmitButton>
            </ActionForm>
          </>
        }
      />

      <Panel
        title="Add a company"
        description="Use the board name from the company's careers page: boards.greenhouse.io/NAME, jobs.lever.co/NAME or jobs.ashbyhq.com/NAME. Its roles appear right away."
      >
        <ActionForm
          action={addJobCompanyAction}
          resetOnSuccess
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_0.9fr_1fr_1.2fr_auto] lg:items-end"
        >
          <Field label="Company" htmlFor="job-name">
            <Input id="job-name" name="name" required maxLength={80} placeholder="Stripe" />
          </Field>
          <Field label="Job board" htmlFor="job-ats">
            <Select id="job-ats" name="ats" defaultValue="greenhouse">
              <option value="greenhouse">Greenhouse</option>
              <option value="lever">Lever</option>
              <option value="ashby">Ashby</option>
            </Select>
          </Field>
          <Field label="Board name" htmlFor="job-token">
            <Input id="job-token" name="token" required maxLength={100} placeholder="stripe" />
          </Field>
          <Field label="Website (optional)" htmlFor="job-site">
            <Input
              id="job-site"
              name="website"
              type="url"
              maxLength={200}
              placeholder="https://stripe.com"
            />
          </Field>
          <SubmitButton variant="accent" size="sm">
            Add
          </SubmitButton>
        </ActionForm>
      </Panel>

      <Panel
        title="Approved companies"
        description="Hide a company to take its roles off the board without losing it."
      >
        <ul className="divide-line divide-y">
          {companies.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="text-paper flex items-center gap-2 text-sm font-medium">
                  {c.name}
                  {!c.active ? <Badge>Hidden</Badge> : null}
                </p>
                <p className="text-subtle text-xs">
                  {FEEDS[c.ats]} · {c.token} · {c.jobs} {c.jobs === 1 ? "role" : "roles"} ·{" "}
                  {c.lastSynced
                    ? `refreshed ${timeFmt.format(new Date(c.lastSynced))}`
                    : "not refreshed yet"}
                </p>
                {c.lastError ? (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-red-500">
                    <AlertTriangle className="size-3.5" aria-hidden="true" /> Last refresh failed:{" "}
                    {c.lastError}
                  </p>
                ) : null}
              </div>
              <ActionForm
                action={setJobCompanyActiveAction}
                hidden={{ id: c.id, active: c.active ? "" : "on" }}
                inlineStatus
              >
                <SubmitButton variant="ghost" size="sm">
                  {c.active ? "Hide" : "Show"}
                </SubmitButton>
              </ActionForm>
              <ActionForm
                action={removeJobCompanyAction}
                hidden={{ id: c.id }}
                confirm={`Remove ${c.name} and its ${c.jobs} roles from the job board?`}
                inlineStatus
              >
                <SubmitButton variant="ghost" size="sm">
                  Remove
                </SubmitButton>
              </ActionForm>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
