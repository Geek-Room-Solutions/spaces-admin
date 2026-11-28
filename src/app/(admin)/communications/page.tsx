import Link from "next/link";
import { notFound } from "next/navigation";

import { getAdminCommunications } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata = { title: "Communications overview" };
export default async function CommunicationsOverview({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  // The layout only supplies presentation; this page independently guards guessed URLs.
  await requirePlatformAdmin("/communications");
  const params = await searchParams;
  const offset = params.offset && /^\d{1,7}$/.test(params.offset) ? Number(params.offset) : 0;
  if (offset > 1000000) notFound();
  const overview = await getAdminCommunications(offset);
  if (!overview) {
    return (
      <main className="mx-auto max-w-5xl p-8">
        <h1>Communications overview</h1>
        <p>Reply history is unavailable. Check database migrations and inbox setup.</p>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Communications overview</h1>
      <p>
        Platform administrators only. Read-only overview across events; open an event to inspect
        authorized reply history. No outbound reply sending.
      </p>
      <p>
        Counts exclude quarantined, deleted, purged and expired replies. Receiving setup is not
        proof of worker health.
      </p>
      <table className="w-full text-left">
        <thead>
          <tr>
            <th>Event</th>
            <th>Unread</th>
            <th>Retained replies</th>
          </tr>
        </thead>
        <tbody>
          {overview.rows.map((row) => (
            <tr key={row.id}>
              <td>
                <Link
                  className="underline"
                  href={siteUrl(
                    `/organizer/${encodeURIComponent(row.organizationId)}/events/${encodeURIComponent(row.id)}/communications`,
                  )}
                >
                  {row.title}
                </Link>
              </td>
              <td>{row.unread}</td>
              <td>{row.replies}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!overview.rows.length && <p>No events on this page.</p>}
      <nav className="flex gap-4" aria-label="Event pages">
        {offset > 0 && <Link href={`?offset=${Math.max(0, offset - 100)}`}>Previous events</Link>}
        {overview.hasMore && <Link href={`?offset=${offset + 100}`}>Next events</Link>}
      </nav>
    </main>
  );
}
