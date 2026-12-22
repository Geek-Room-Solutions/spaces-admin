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

export type NewsletterPreview = {
  preview: {
    selected: number;
    eligible: number;
    excluded: number;
    blocked?: string;
    confirmationToken: string;
    previews: { relationship: string; subject: string; html: string; text: string }[];
  };
  imported: number;
};

type DataState<T> = FormState & { data?: T };

/** Strips nothing the client shouldn't see: the newsletter API answers only counts and HTML. */
function withData<T>(result: ActionResult<T>): DataState<T> {
  if (!result.ok) return { error: result.error };
  return { ok: true, message: result.message, data: result.data };
}

export async function uploadNewsletterBannerAction(formData: FormData) {
  return withData(await submit<{ url: string }>("/api/v1/admin/newsletter/banner", formData));
}

export async function createNewsletterListAction(formData: FormData) {
  const result = await submit<{ list: { id: string } }>("/api/v1/admin/newsletter/lists", formData);
  if (result.ok) revalidatePath("/newsletter");
  return withData(result);
}

export async function deleteNewsletterListAction(listId: string) {
  const id = z.string().trim().min(1).max(64).safeParse(listId);
  if (!id.success) return { error: "Unknown list." } as FormState;
  const result = await submit(
    `/api/v1/admin/newsletter/lists/${encodeURIComponent(id.data)}`,
    {},
    {
      method: "DELETE",
    },
  );
  return settle(result, ["/newsletter"]);
}

export async function previewNewsletterAction(formData: FormData) {
  return withData(
    await submit<NewsletterPreview>("/api/v1/admin/newsletter/preview", formToObject(formData)),
  );
}

export async function sendNewsletterAction(formData: FormData) {
  const result = await submit<{ queued: number }>(
    "/api/v1/admin/newsletter/send",
    formToObject(formData),
  );
  return settle(result, ["/activity", "/"]);
}

export async function cancelNewsletterSendAction(sendId: string) {
  const id = z.string().uuid().safeParse(sendId);
  if (!id.success) return { error: "Unknown newsletter." } as FormState;
  const result = await submit<{ cancelled: number }>(
    `/api/v1/admin/newsletter/sends/${id.data}/cancel`,
    {},
  );
  return settle(result, ["/newsletter", "/activity"]);
}

export async function addJobCompanyAction(_: FormState, formData: FormData): Promise<FormState> {
  const result = await submit("/api/v1/admin/jobs/companies", formToObject(formData));
  return settle(result, ["/jobs"]);
}

export async function setJobCompanyActiveAction(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = z.string().trim().min(1).max(100).safeParse(formData.get("id"));
  if (!id.success) return { error: "Unknown company." };
  const result = await submit(
    `/api/v1/admin/jobs/companies/${encodeURIComponent(id.data)}/active`,
    {
      active: formData.get("active") === "on" ? "on" : "",
    },
  );
  return settle(result, ["/jobs"]);
}

export async function removeJobCompanyAction(_: FormState, formData: FormData): Promise<FormState> {
  const id = z.string().trim().min(1).max(100).safeParse(formData.get("id"));
  if (!id.success) return { error: "Unknown company." };
  const result = await submit(
    `/api/v1/admin/jobs/companies/${encodeURIComponent(id.data)}`,
    {},
    { method: "DELETE" },
  );
  return settle(result, ["/jobs"]);
}

export async function syncJobsAction(): Promise<FormState> {
  const result = await submit("/api/v1/admin/jobs/sync", {});
  return settle(result, ["/jobs"]);
}
