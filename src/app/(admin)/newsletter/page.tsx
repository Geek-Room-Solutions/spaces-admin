import { Download } from "lucide-react";
import type { Metadata } from "next";

import { NewsletterComposer } from "@/components/admin/newsletter-composer";
import { NewsletterSends } from "@/components/admin/newsletter-sends";
import { ConsoleHeader } from "@/components/console/ui";
import { getNewsletter, getNewsletterSends } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";
import { formatNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Newsletter" };

export default async function NewsletterPage() {
  await requirePlatformAdmin("/newsletter");
  const [{ superAdmin, subscribers, lists = [] }, { sends }] = await Promise.all([
    getNewsletter(),
    getNewsletterSends(),
  ]);
  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <ConsoleHeader
        title="Newsletter"
        description={
          <>
            <strong className="text-paper">{formatNumber(subscribers)}</strong> people said yes to
            the Geek Room newsletter. Unsubscribed and bounced addresses are always skipped.
          </>
        }
        actions={
          superAdmin ? (
            <a
              href="/newsletter/export"
              download
              className="border-line-strong bg-ink-2 text-paper hover:bg-ink-3 inline-flex min-h-9 items-center gap-2 rounded-lg border px-4 text-sm font-medium"
            >
              <Download className="size-4" aria-hidden="true" />
              Export subscribers (CSV)
            </a>
          ) : null
        }
      />
      <NewsletterSends sends={sends} superAdmin={superAdmin} />
      <NewsletterComposer subscribers={subscribers} lists={lists} />
    </main>
  );
}
