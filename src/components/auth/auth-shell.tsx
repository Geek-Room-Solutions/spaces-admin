import { ArrowLeft, ArrowUpRight, CalendarDays, Code2, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/brand/logo";
import { siteUrl } from "@/lib/site";

/** A focused account experience with an editorial community panel on larger screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate flex min-h-dvh flex-col px-4 sm:px-8 lg:px-12">
      <header className="mx-auto flex w-full max-w-[1160px] items-center justify-between py-6 sm:py-8">
        <Link
          href={siteUrl("/")}
          aria-label="Geek Space home"
          className="text-paper flex items-center gap-2.5 text-lg font-semibold tracking-tight"
        >
          <LogoMark className="h-7" /> Geek Space
        </Link>
        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href={siteUrl("/hackathons")}
            className="text-muted hover:text-paper flex items-center gap-2 text-sm transition-colors"
          >
            <ArrowLeft className="size-4" />{" "}
            <span className="hidden sm:inline">Back to events</span>
            <span className="sm:hidden">Events</span>
          </Link>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-[1160px] flex-1 items-center py-4 sm:py-8">
        <div className="border-line bg-ink-2 grid w-full grid-cols-1 overflow-hidden rounded-[28px] border shadow-[0_24px_90px_-40px_rgb(0_0_0/0.25)] lg:grid-cols-[0.95fr_1.05fr] lg:rounded-[36px]">
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#111214] p-10 text-white lg:flex xl:p-12">
            <div
              aria-hidden="true"
              className="absolute -top-24 -right-36 size-[450px] rounded-full bg-[#f4511b]/15 blur-[90px]"
            />
            <div className="relative">
              <div className="mb-12 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium tracking-[0.12em] text-white/75 uppercase">
                <span className="size-1.5 rounded-full bg-[#ff784c]" /> Your next chapter
              </div>
              <h2 className="text-[clamp(2.5rem,4vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.055em]">
                Good people.
                <br />
                Great ideas.
                <br />
                <span className="text-[#ff784c]">You belong here.</span>
              </h2>
              <p className="mt-5 max-w-[320px] text-[15px] leading-relaxed text-white/60">
                Find your people, learn something new, and turn your next idea into something real.
              </p>
              <div className="mt-10 space-y-3">
                {[
                  {
                    Icon: CalendarDays,
                    title: "Show up for something good",
                    detail: "Meetups, workshops & speaker sessions",
                  },
                  {
                    Icon: Code2,
                    title: "Make things. Make connections.",
                    detail: "Hackathons & a community of builders",
                  },
                  {
                    Icon: Users,
                    title: "One account, every opportunity",
                    detail: "Your events, teams & updates in one place",
                  },
                ].map(({ Icon, title, detail }) => (
                  <div
                    key={title}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-[#ff986f]">
                      <Icon className="size-[18px]" strokeWidth={1.6} />
                    </span>
                    <div>
                      <p className="text-[13px] font-medium">{title}</p>
                      <p className="mt-1 text-xs text-white/45">{detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative mt-12 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-white/50">
              <span className="flex items-center gap-2">
                <Sparkles className="size-3.5 text-[#ff986f]" /> Built for the curious.
              </span>
              <Link
                href={siteUrl("/hackathons")}
                className="flex items-center gap-1.5 text-white/70 hover:text-white"
              >
                Explore events <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </aside>
          <div className="flex min-w-0 items-center justify-center px-6 py-9 sm:px-12 sm:py-12 lg:px-12 xl:px-16">
            <div className="w-full max-w-[400px]">{children}</div>
          </div>
        </div>
      </div>
      <footer className="text-muted mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-3 py-6 text-xs">
        <p>© {new Date().getFullYear()} Geek Room</p>
        <div className="flex gap-5">
          <Link href={siteUrl("/legal/privacy-policy")} className="hover:text-paper">
            Privacy
          </Link>
          <Link href={siteUrl("/legal/terms-and-conditions")} className="hover:text-paper">
            Terms
          </Link>
          <Link href={siteUrl("/contact-us")} className="hover:text-paper">
            Need help?
          </Link>
        </div>
      </footer>
    </section>
  );
}
