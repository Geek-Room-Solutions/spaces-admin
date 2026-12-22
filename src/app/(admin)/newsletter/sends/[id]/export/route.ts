import { apiRequest } from "@/lib/api/client";

export const dynamic = "force-dynamic";

/** Streams one send's report CSV from the API, which checks super admin access and audits it. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found.", { status: 404 });
  const response = await apiRequest(`/api/v1/admin/newsletter/sends/${id}/export`);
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
      "Content-Disposition": 'attachment; filename="newsletter-report.csv"',
      "Cache-Control": "no-store",
    },
  });
}
