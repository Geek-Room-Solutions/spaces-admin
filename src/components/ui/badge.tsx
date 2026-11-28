import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const tones = {
  neutral: "border-line bg-ink-3 text-muted",
  orange: "border-orange/20 bg-orange-soft text-orange",
  teal: "border-teal/20 bg-teal-soft text-teal",
  success: "border-success/20 bg-success-soft text-success",
  paper: "border-transparent bg-paper text-ink",
} as const;

export type BadgeTone = keyof typeof tones;

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] leading-5 font-medium tracking-[-0.005em] in-data-[console]:rounded-md in-data-[console]:px-2 in-data-[console]:text-[11.5px]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
