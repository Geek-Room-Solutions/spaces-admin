import { apiRequest } from "@/lib/api/client";

export const dynamic = "force-dynamic";

/** Streams the subscriber CSV from the API, which checks super admin access and audits it. */
export async function GET() {
  const response = await apiRequest("/api/v1/admin/newsletter/export");
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
    return new Response(payload.error?.message ?? "Export failed.", {
      status: response.status,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return new Response(response.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        response.headers.get("Content-Disposition") ??
        'attachment; filename="geekroom-newsletter-subscribers.csv"',
      "Cache-Control": "no-store",
    },
  });
}
