"use client";

import {
  Activity,
  ClipboardCheck,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  MessagesSquare,
  ShieldCheck,
  type LucideIcon,
  Briefcase,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export type AdminNavItem = { href: string; label: string; count?: number };

const ICONS: Record<string, LucideIcon> = {
  "/": LayoutDashboard,
  "/reviews": ClipboardCheck,
  "/homepage": LayoutTemplate,
  "/admins": ShieldCheck,
  "/activity": Activity,
  "/communications": MessagesSquare,
  "/newsletter": Mail,
  "/jobs": Briefcase,
};

/** Section tabs for the platform admin console; highlights the current section. */
export function AdminNav({ items }: { items: AdminNavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Platform admin" className="border-line bg-ink/60 border-b backdrop-blur">
      <ul className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-10">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = ICONS[item.href];
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition-colors",
                  active
                    ? "bg-ink-3 text-paper font-medium"
                    : "text-muted hover:text-paper hover:bg-ink-2",
                )}
              >
                {Icon ? (
                  <Icon className={cn("size-4", active ? "text-orange" : "text-subtle")} />
                ) : null}
                {item.label}
                {item.count ? (
                  <span className="bg-orange min-w-5 rounded-full px-1.5 text-center font-mono text-[10px] leading-5 font-semibold text-white">
                    {item.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
