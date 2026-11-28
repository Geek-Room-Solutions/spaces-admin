import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * An event banner that always shows the whole image at its own aspect ratio,
 * scaled to fit its box, over a blurred wash of itself to fill any gap.
 * The parent must be `relative` with a size (e.g. an `aspect-*` class).
 */
export function BannerImage({
  src,
  alt = "",
  sizes,
  priority,
  className,
}: {
  src: string;
  alt?: string;
  sizes: string;
  priority?: boolean;
  /** Extra classes for the visible image, e.g. hover scale or grayscale. */
  className?: string;
}) {
  return (
    <span className="absolute inset-0 overflow-hidden bg-[#0b0b0c]">
      <Image
        src={src}
        alt=""
        aria-hidden="true"
        fill
        sizes={sizes}
        className="scale-110 object-cover opacity-60 blur-2xl"
      />
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes={sizes}
        className={cn("object-contain", className)}
      />
    </span>
  );
}
