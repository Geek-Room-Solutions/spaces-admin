import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-sans font-medium tracking-[-0.01em] whitespace-nowrap select-none transition-[transform,background-color,color,border-color,box-shadow] duration-300 ease-[var(--ease-spring)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 " +
  // Inside the organizer console: squarer corners, no glow, no bounce. A tool, not a landing page.
  "in-data-[console]:rounded-lg in-data-[console]:shadow-none in-data-[console]:active:scale-100 in-data-[console]:duration-150";

const variants = {
  primary: "bg-paper text-ink hover:bg-paper/85 shadow-[0_8px_20px_-8px_rgb(0_0_0/0.35)]",
  accent: "bg-orange text-white hover:bg-orange-deep shadow-[0_10px_24px_-10px_var(--gr-orange)]",
  ghost: "border border-line-strong bg-ink-2/55 text-paper backdrop-blur-md hover:bg-ink-2",
  subtle: "bg-ink-3 text-paper hover:bg-ink-4",
  link: "text-orange hover:text-orange-deep active:scale-100",
} as const;

const sizes = {
  sm: "min-h-9 px-4 py-1.5 text-[13px] in-data-[console]:min-h-8 in-data-[console]:px-3",
  md: "min-h-11 px-5 py-2.5 text-sm in-data-[console]:min-h-9 in-data-[console]:px-4",
  lg: "min-h-12 px-7 py-3 text-[15px]",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

type StyleProps = { variant?: ButtonVariant; size?: ButtonSize; className?: string };

export function buttonStyles({ variant = "primary", size = "md", className }: StyleProps = {}) {
  return cn(base, variants[variant], variant !== "link" && sizes[size], className);
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<"button"> & StyleProps) {
  return <button className={buttonStyles({ variant, size, className })} {...props} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  StyleProps & { external?: boolean };

export function ButtonLink({ variant, size, className, external, ...props }: ButtonLinkProps) {
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <Link className={buttonStyles({ variant, size, className })} {...externalProps} {...props} />
  );
}
