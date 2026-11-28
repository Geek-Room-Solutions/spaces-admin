"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import type { FormState } from "@/components/forms/action-form";
import { formToObject, submit, type ActionResult } from "@/lib/api/actions";

/**
 * The platform admin actions. Validation, the admin / super admin checks, audit and emails all
 * run in the API (docs/api/admin.md), which answers with the original messages; these only
 * forward the form and refresh the same pages the original actions did. Paths on the builder
 * site (`/hackathons/…`) are revalidated by the API's cache invalidation, not from here.
 */

/** FormState only: the extras submit() adds stay on the server. */
function settle(result: ActionResult, paths: string[]): FormState {
  if (!result.ok) return { error: result.error };
  for (const path of paths) revalidatePath(path);
  return { ok: true, message: result.message };
}

export async function addAdminAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await submit("/api/v1/admin/admins", formToObject(formData));
  return settle(result, ["/admins"]);
}

export async function removeAdminAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await submit("/api/v1/admin/admins", formToObject(formData), {
    method: "DELETE",
  });
  return settle(result, ["/admins"]);
}

const hackathonIdSchema = z.string().trim().min(1).max(64);

/** A platform admin's decision on a hosted event. */
export async function decideReviewAction(_: FormState, formData: FormData): Promise<FormState> {
  // The event id moved from the body to the path; it is still checked like the original field.
  const id = hackathonIdSchema.safeParse(formData.get("hackathonId"));
  if (!id.success) return { error: id.error.issues[0]?.message ?? "Check the form." };
  const { hackathonId: _hackathonId, ...body } = formToObject(formData);
  const result = await submit(
    `/api/v1/admin/reviews/${encodeURIComponent(id.data)}/decision`,
    body,
  );
  // Listing changed: the API dropped its cached public reads; rebuild the pages that show events.
  return settle(result, ["/reviews", "/"]);
}

export async function saveHomepageAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await submit("/api/v1/admin/homepage", formToObject(formData), {
    method: "PUT",
  });
  return settle(result, ["/", "/homepage"]);
}
