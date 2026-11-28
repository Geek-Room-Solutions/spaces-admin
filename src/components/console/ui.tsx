import { Info } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

import { fieldClass } from "@/components/forms/field-class";
import { GlassSelect, type GlassSelectProps } from "@/components/ui/glass-select";
import { cn } from "@/lib/utils";

import { CheckedInput } from "./checked-input";

/** Page title row for console screens. */
export function ConsoleHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="border-line flex flex-wrap items-end justify-between gap-4 border-b pb-5">
      <div className="min-w-0">
        <h1 className="text-paper text-[22px] leading-tight font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        {description ? (
          <p className="text-muted mt-1 max-w-2xl text-sm leading-relaxed">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border-line bg-ink-2 rounded-xl border", className)}>
      {title ? (
        <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-paper text-sm font-semibold">{title}</h2>
            {description ? <p className="text-subtle mt-0.5 text-xs">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

/**
 * A field label with its explanation behind an (i): hover or focus shows it as a tooltip, so
 * fields side by side keep their inputs on one line whether or not they have a hint.
 */
export function FieldLabel({
  label,
  hint,
  htmlFor,
  required,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  required?: boolean;
}) {
  const tipId = useId();
  return (
    <div className="group/tip relative flex items-center gap-1.5">
      <label
        htmlFor={htmlFor}
        className="text-paper text-sm font-medium"
        aria-describedby={hint ? tipId : undefined}
      >
        {label}
        {required ? <span className="text-orange"> *</span> : null}
      </label>
      {hint ? (
        <>
          <span
            tabIndex={0}
            aria-label={`About ${label}`}
            aria-describedby={tipId}
            className="text-subtle hover:text-paper focus-visible:text-paper focus-visible:ring-orange/60 grid size-4 cursor-help place-items-center rounded-full outline-none focus-visible:ring-2"
          >
            <Info className="size-3.5" aria-hidden="true" />
          </span>
          <span
            id={tipId}
            role="tooltip"
            className="border-line-strong bg-ink-2 text-muted pointer-events-none invisible absolute bottom-full left-0 z-30 mb-2 w-max max-w-[min(18rem,100%)] translate-y-1 rounded-xl border px-3 py-2 text-xs leading-relaxed opacity-0 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] transition-[opacity,transform] duration-150 group-focus-within/tip:visible group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100 group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100"
          >
            {hint}
          </span>
        </>
      ) : null}
    </div>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  required,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <FieldLabel label={label} hint={hint} htmlFor={htmlFor} required={required} />
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  // Links and emails check themselves as they're typed.
  if (props.type === "url" || props.type === "email")
    return <CheckedInput className={className} {...props} />;
  return <input className={cn(fieldClass, "py-2.5", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldClass, "resize-y py-2.5", className)} {...props} />;
}

/** The platform dropdown (glass panel) with the console field look. */
export function Select(props: GlassSelectProps) {
  return <GlassSelect {...props} />;
}

export function Checkbox({
  label,
  hint,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="accent-orange mt-0.5 size-4 shrink-0" {...props} />
      <span>
        <span className="text-paper block text-sm">{label}</span>
        {hint ? <span className="text-subtle block text-xs">{hint}</span> : null}
      </span>
    </label>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-line-strong rounded-xl border border-dashed px-6 py-12 text-center">
      <p className="text-paper text-sm font-semibold">{title}</p>
      {children ? <div className="text-muted mt-2 text-sm">{children}</div> : null}
    </div>
  );
}
