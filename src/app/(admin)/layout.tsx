import { AdminNav } from "@/components/admin/admin-nav";
import { ConsoleTopbar } from "@/components/console/topbar";
import { getAdminNav } from "@/lib/api/admin";
import { requirePlatformAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Platform admin console. Pages guard themselves too; this only shapes the frame. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePlatformAdmin();
  const {
    superAdmin,
    counts: { pending },
  } = await getAdminNav();
  const items = [
    { href: "/", label: "Overview" },
    { href: "/reviews", label: "Reviews", count: pending },
    { href: "/homepage", label: "Homepage" },
    { href: "/admins", label: superAdmin ? "Admins" : "Team" },
    { href: "/activity", label: "Activity" },
    { href: "/communications", label: "Communications" },
    { href: "/newsletter", label: "Newsletter" },
    { href: "/jobs", label: "Jobs" },
  ];
  return (
    <>
      <ConsoleTopbar label="Platform admin" />
      <AdminNav items={items} />
      <div className="px-4 py-10 sm:px-6 sm:py-12 lg:px-10">{children}</div>
    </>
  );
}
