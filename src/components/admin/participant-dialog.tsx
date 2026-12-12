"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * The participant detail panel. The page renders it server-side from `?user=`, so it works
 * without JavaScript and survives a reload or a shared link; this only adds Escape to close,
 * focus on open and a locked page scroll.
 */
export function ParticipantDialog({
  closeHref,
  title,
  children,
}: {
  closeHref: string;
  title: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push(closeHref, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [closeHref, router]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <Link
        href={closeHref}
        scroll={false}
        aria-label="Close"
        tabIndex={-1}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="border-line bg-ink relative flex h-full w-full max-w-2xl flex-col border-l shadow-[0_0_60px_-10px_rgba(0,0,0,0.8)] outline-none"
      >
        <Link
          href={closeHref}
          scroll={false}
          aria-label="Close"
          className="text-muted hover:text-paper hover:bg-ink-3 absolute top-4 right-4 z-10 grid size-8 place-items-center rounded-lg"
        >
          <X className="size-4" />
        </Link>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
