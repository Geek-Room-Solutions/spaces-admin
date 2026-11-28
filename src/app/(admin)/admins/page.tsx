import { ShieldCheck, Crown } from "lucide-react";
import type { Metadata } from "next";

import { ConsoleHeader, Field, Input, Panel } from "@/components/console/ui";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { Badge } from "@/components/ui/badge";
import { getPlatformAdmins } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";

import { addAdminAction, removeAdminAction } from "../actions";

export const metadata: Metadata = { title: "Admins" };

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

export default async function AdminsPage() {
  await requirePlatformAdmin("/admins");
  const { superAdmin, supers, admins } = await getPlatformAdmins();

  return (
    <div className="max-w-4xl space-y-6">
      <ConsoleHeader
        title={superAdmin ? "Admins" : "Team"}
        description="Platform admins review hosted events, edit the homepage and can open every organization's console. Their own events are listed without review."
      />

      {superAdmin ? (
        <Panel
          title="Add an admin"
          description="Access starts once they sign in with this address and it's verified."
        >
          <ActionForm
            action={addAdminAction}
            resetOnSuccess
            className="flex flex-wrap items-end gap-3"
          >
            <Field label="Email" htmlFor="admin-email" className="min-w-[260px] flex-1">
              <Input
                id="admin-email"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="off"
                placeholder="name@example.com"
              />
            </Field>
            <SubmitButton variant="accent" size="sm">
              Add admin
            </SubmitButton>
          </ActionForm>
        </Panel>
      ) : null}

      <Panel
        title="Super admins"
        description="Set in the PLATFORM_ADMIN_EMAILS environment variable. Only they can add or remove admins."
      >
        {supers.length ? (
          <ul className="divide-line divide-y">
            {supers.map((email) => (
              <li key={email} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Crown className="text-orange size-4 shrink-0" />
                <span className="text-paper min-w-0 flex-1 truncate text-sm">{email}</span>
                <Badge tone="orange">Super admin</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">None configured.</p>
        )}
      </Panel>

      <Panel title="Admins" description="Added here by a super admin.">
        {admins.length ? (
          <ul className="divide-line divide-y">
            {admins.map((a) => (
              <li
                key={a.email}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <ShieldCheck className="text-teal size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-paper truncate text-sm">{a.email}</p>
                  <p className="text-subtle text-xs">
                    Added {dateFmt.format(a.createdAt)}
                    {a.addedByName ? ` by ${a.addedByName}` : ""}
                  </p>
                </div>
                {superAdmin ? (
                  <ActionForm
                    action={removeAdminAction}
                    hidden={{ email: a.email }}
                    confirm={`Remove ${a.email} as a platform admin?`}
                    inlineStatus
                  >
                    <SubmitButton variant="ghost" size="sm">
                      Remove
                    </SubmitButton>
                  </ActionForm>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">No admins added yet.</p>
        )}
      </Panel>
    </div>
  );
}
