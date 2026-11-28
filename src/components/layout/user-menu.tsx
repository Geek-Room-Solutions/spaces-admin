"use client";

import { authClient, useSession } from "@/lib/auth-client";
import { Building2, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";

import { ButtonLink } from "@/components/ui/button";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Sign-in button for guests, avatar dropdown for signed-in builders. */
export function UserMenu({ className }: { className?: string }) {
  const { data: session, isPending } = useSession();
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (isPending)
    return <span className={cn("bg-ink-3 size-8 animate-pulse rounded-full", className)} />;

  if (!session) {
    return (
      <ButtonLink href="/auth" variant="primary" size="sm" className={className}>
        Sign in
      </ButtonLink>
    );
  }

  const { user } = session;
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="ring-line-strong hover:ring-orange ml-1 block rounded-full ring-1 ring-offset-2 ring-offset-transparent transition-shadow"
      >
        {user.image ? (
          <Image src={user.image} alt="" width={32} height={32} className="size-8 rounded-full" />
        ) : (
          <span className="bg-orange grid size-8 place-items-center rounded-full text-xs font-semibold text-white">
            {initials(user.name)}
          </span>
        )}
      </button>
      {open ? (
        <div className="border-line bg-ink-2 absolute top-full right-0 mt-3 w-64 origin-top-right animate-[fade-up_0.35s_var(--ease-out-expo)_both] rounded-2xl border p-1.5 shadow-[var(--glass-shadow)]">
          <div className="border-line mb-1 border-b px-3 py-3">
            <p className="text-paper truncate text-sm font-semibold">{user.name}</p>
            <p className="text-subtle truncate text-xs">{user.email}</p>
          </div>
          <Link
            href={siteUrl("/dashboard")}
            onClick={() => setOpen(false)}
            className="text-paper hover:bg-ink-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm"
          >
            <LayoutDashboard className="text-subtle size-4" /> My Programs
          </Link>
          <Link
            href={siteUrl("/profile")}
            onClick={() => setOpen(false)}
            className="text-paper hover:bg-ink-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm"
          >
            <UserRound className="text-subtle size-4" /> Profile
          </Link>
          <Link
            href={siteUrl("/organizer")}
            onClick={() => setOpen(false)}
            className="text-paper hover:bg-ink-3 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm"
          >
            <Building2 className="text-subtle size-4" /> Organizations
          </Link>
          <button
            type="button"
            onClick={async () => {
              setError(null);
              try {
                const result = await authClient.signOut();
                if (result.error) throw new Error("Sign-out failed");
                setOpen(false);
                window.location.assign(siteUrl("/"));
              } catch {
                setError("Could not sign out. Please try again.");
              }
            }}
            className="text-paper hover:bg-ink-3 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm"
          >
            <LogOut className="text-subtle size-4" /> Sign out
          </button>
          {error ? (
            <p role="alert" className="px-3 text-sm text-red-300">
              {error}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
