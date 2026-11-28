import "server-only";

import type { FormState } from "@/components/forms/action-form";

import { apiRequest, type Query } from "./client";

/** FormData → plain object; repeated keys become arrays, checkboxes stay "on". */
export function formToObject(formData: FormData) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue; // React's own action bookkeeping
    const values = formData.getAll(key).filter((v): v is string => typeof v === "string");
    out[key] = values.length > 1 ? values : values[0];
  }
  return out;
}

const hasFile = (formData: FormData) =>
  [...formData.values()].some((v) => typeof v !== "string" && v.size > 0);

export type FieldErrors = Record<string, string[] | undefined>;

/**
 * FormState plus what some forms need beyond it: the payload's `data`, the API's per-field
 * messages (422 `fieldErrors`) and the HTTP status of a failure. Strip the extras before
 * returning it from a server action whose state type doesn't have them.
 */
export type ActionResult<T = unknown> = FormState & {
  data?: T;
  fieldErrors?: FieldErrors;
  status?: number;
};

/**
 * Runs a mutation and maps the answer to the FormState the forms already render:
 * `{ ok, message }` on success, `{ error }` with the API's message otherwise.
 * Forms with a file are sent as multipart, everything else as the formToObject JSON.
 */
export async function submit<T = unknown>(
  path: string,
  input: FormData | Record<string, unknown>,
  options: { method?: "POST" | "PUT" | "PATCH" | "DELETE"; query?: Query } = {},
): Promise<ActionResult<T>> {
  const body = input instanceof FormData ? (hasFile(input) ? input : formToObject(input)) : input;
  let response: Response;
  try {
    response = await apiRequest(path, {
      method: options.method ?? "POST",
      body,
      query: options.query,
    });
  } catch {
    return { error: "We couldn't reach the server. Please try again." };
  }
  let payload: {
    ok?: boolean;
    message?: string;
    data?: T;
    error?: { message?: string; fieldErrors?: FieldErrors };
  } = {};
  try {
    payload = await response.json();
  } catch {
    // Empty or non-JSON body.
  }
  if (!response.ok) {
    const fieldErrors = payload.error?.fieldErrors;
    if (response.status === 401)
      return { status: 401, error: payload.error?.message ?? "Please sign in again." };
    return {
      status: response.status,
      error: payload.error?.message ?? "Something went wrong. Please try again.",
      ...(fieldErrors ? { fieldErrors } : {}),
    };
  }
  return { ok: true, message: payload.message || "Saved", data: payload.data };
}
