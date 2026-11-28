import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Checkbox, ConsoleHeader, Field, Input, Panel, Select } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getHomepageEditor } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatShortRange, yearOf } from "@/lib/dates";
import { getProgramStatus } from "@/lib/programs";
import { siteUrl } from "@/lib/site";
import { formatNumber } from "@/lib/utils";

import { saveHomepageAction } from "../actions";

export const metadata: Metadata = { title: "Homepage" };

const STATUS_TONE = { live: "orange", upcoming: "teal", ended: "neutral" } as const;

function Radio({
  name,
  value,
  defaultChecked,
  label,
  hint,
}: {
  name: string;
  value: string;
  defaultChecked: boolean;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="accent-orange mt-0.5 size-4 shrink-0"
      />
      <span>
        <span className="text-paper block text-sm">{label}</span>
        {hint ? <span className="text-subtle block text-xs">{hint}</span> : null}
      </span>
    </label>
  );
}

/** Homepage CMS: the spotlight event under the hero, its two chips and the featured cards. */
export default async function HomepageEditor() {
  await requirePlatformAdmin("/homepage");
  // `auto` is resolveHomepage() with the spotlight forced to automatic, worked out by the API.
  const { config, programs, auto } = await getHomepageEditor();
  const autoSpotlight = auto.spotlight;
  const autoTitles = auto.spotlights.map((s) => s.program.title).join(", ");
  const autoTeams =
    autoSpotlight && (autoSpotlight.participants ?? 0) + (autoSpotlight.registered ?? 0) > 0
      ? formatNumber((autoSpotlight.participants ?? 0) + (autoSpotlight.registered ?? 0))
      : null;
  const selected = new Map(config.featured.ids.map((id, i) => [id, i + 1]));

  return (
    <div className="max-w-4xl space-y-6">
      <ConsoleHeader
        title="Homepage"
        description="Choose what the homepage shows. Only published events can be picked; anything unpublished later is skipped automatically."
        actions={
          <Link
            href={siteUrl("/")}
            target="_blank"
            className="border-line-strong text-muted hover:text-paper inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs"
          >
            View homepage <ArrowUpRight className="size-3" />
          </Link>
        }
      />

      <ActionForm action={saveHomepageAction} className="space-y-6">
        <Panel
          title="Spotlight"
          description="The big banner under the hero headline. With several events it rotates between them."
        >
          <div className="space-y-3">
            <Radio
              name="spotlightMode"
              value="auto"
              defaultChecked={config.spotlight.mode === "auto"}
              label="Automatic"
              hint={
                autoSpotlight
                  ? `Every live or upcoming featured event, or the first event if none is featured. Right now: ${autoTitles}`
                  : "No published events yet."
              }
            />
            <Radio
              name="spotlightMode"
              value="manual"
              defaultChecked={config.spotlight.mode === "manual"}
              label="Pick an event"
            />
            <Select
              name="spotlightId"
              defaultValue={config.spotlight.hackathonId ?? ""}
              aria-label="Spotlight event"
              className="max-w-md"
            >
              <option value="">Choose an event…</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({getProgramStatus(p)})
                </option>
              ))}
            </Select>
          </div>
        </Panel>

        <Panel
          title="Spotlight chips"
          description="The two floating facts beside the banner. Leave a value empty to fill it from each spotlight event; a typed value is used only when one event is spotlighted."
        >
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <fieldset className="space-y-3">
              <legend className="text-paper text-sm font-medium">Teams chip (left)</legend>
              <Checkbox name="teamsShow" label="Show" defaultChecked={config.teamsChip.show} />
              <Field label="Value" htmlFor="teamsValue">
                <Input
                  id="teamsValue"
                  name="teamsValue"
                  maxLength={24}
                  defaultValue={config.teamsChip.value}
                  placeholder={autoTeams ? `Automatic: ${autoTeams}` : "e.g. 1000+"}
                />
              </Field>
              <Field label="Label" htmlFor="teamsLabel" required>
                <Input
                  id="teamsLabel"
                  name="teamsLabel"
                  maxLength={40}
                  required
                  defaultValue={config.teamsChip.label}
                />
              </Field>
            </fieldset>
            <fieldset className="space-y-3">
              <legend className="text-paper text-sm font-medium">Prize chip (right)</legend>
              <Checkbox name="prizeShow" label="Show" defaultChecked={config.prizeChip.show} />
              <Field label="Value" htmlFor="prizeValue">
                <Input
                  id="prizeValue"
                  name="prizeValue"
                  maxLength={24}
                  defaultValue={config.prizeChip.value}
                  placeholder={
                    autoSpotlight?.prizePool
                      ? `Automatic: ${autoSpotlight.prizePool}`
                      : "e.g. $5,000"
                  }
                />
              </Field>
              <Field label="Label" htmlFor="prizeLabel" required>
                <Input
                  id="prizeLabel"
                  name="prizeLabel"
                  maxLength={40}
                  required
                  defaultValue={config.prizeChip.label}
                />
              </Field>
            </fieldset>
          </div>
          <p className="text-subtle mt-4 text-xs">
            A chip with no value (and nothing to fill it from) is hidden.
          </p>
        </Panel>

        <Panel
          title="Featured events"
          description="The card strip under “Find your next hackathon”."
        >
          <div className="space-y-3">
            <Field label="Cards to show" htmlFor="featuredCount" className="max-w-[160px]">
              <Input
                id="featuredCount"
                name="featuredCount"
                type="number"
                min={1}
                max={12}
                required
                defaultValue={config.featured.count}
              />
            </Field>
            <Radio
              name="featuredMode"
              value="auto"
              defaultChecked={config.featured.mode === "auto"}
              label="Automatic"
              hint="Live and upcoming first, then past events."
            />
            <Radio
              name="featuredMode"
              value="manual"
              defaultChecked={config.featured.mode === "manual"}
              label="Pick events"
              hint="Tick the events to show and number them for the order (1 first)."
            />
          </div>

          {programs.length ? (
            <ul className="divide-line mt-4 divide-y">
              {programs.map((p) => {
                const status = getProgramStatus(p);
                return (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <input
                      type="checkbox"
                      name="featured"
                      value={p.id}
                      defaultChecked={selected.has(p.id!)}
                      aria-label={`Feature ${p.title}`}
                      className="accent-orange size-4 shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="text-paper block truncate text-sm">{p.title}</span>
                      <span className="text-subtle text-xs">
                        {formatShortRange(p.startDate, p.endDate)}, {yearOf(p.startDate)}
                      </span>
                    </span>
                    <Badge tone={STATUS_TONE[status]} className="capitalize">
                      {status}
                    </Badge>
                    <Input
                      name={`pos-${p.id}`}
                      type="number"
                      min={1}
                      max={99}
                      defaultValue={selected.get(p.id!) ?? ""}
                      aria-label={`Order for ${p.title}`}
                      className="w-16"
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted mt-4 text-sm">No published events yet.</p>
          )}
        </Panel>

        <div className="flex justify-end">
          <SubmitButton variant="accent">Save homepage</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
