import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/logo";
import { UserMenu } from "@/components/layout/user-menu";
import { siteUrl } from "@/lib/site";

/** Header of the platform admin console. */
export function ConsoleTopbar({
  crumbs,
  label = "Platform admin",
}: {
  crumbs?: ReactNode;
  /** Which console this is. */
  label?: string;
}) {
  return (
    <header className="border-line bg-ink/90 sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-10">
        <Logo />
        <span className="bg-orange-soft text-orange rounded-full px-2.5 py-1 text-xs font-medium">
          {label}
        </span>
        {crumbs ? (
          <nav className="text-subtle hidden min-w-0 items-center gap-2 truncate text-sm md:flex">
            {crumbs}
          </nav>
        ) : null}
        <div className="ml-auto flex items-center gap-3">
          <Link
            href={siteUrl("/")}
            className="text-muted hover:text-paper hidden items-center gap-1 text-xs sm:flex"
          >
            Public site <ArrowUpRight className="size-3" />
          </Link>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
