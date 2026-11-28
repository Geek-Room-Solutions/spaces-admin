"use client";

import { AlertCircle, AlertTriangle, ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { fieldClass } from "@/components/forms/field-class";
import { checkEmail, checkUrl, type LinkVerdict } from "@/lib/console/checks";
import { cn } from "@/lib/utils";

/**
 * A link or email field that checks itself as you type: impossible values are flagged (and block
 * saving), risky ones get a warning, and a good link gets an Open button to try it.
 */
export function CheckedInput({ className, onChange, onBlur, ...props }: ComponentProps<"input">) {
  const ref = useRef<HTMLInputElement>(null);
  const kind = props.type === "email" ? "email" : "url";
  const initial = String(props.value ?? props.defaultValue ?? "");
  const [own, setValue] = useState(initial);
  const value = props.value !== undefined ? String(props.value) : own;
  // Don't nag while someone is still typing a new value; existing values are checked straight away.
  const [touched, setTouched] = useState(Boolean(initial));
  const verdict: LinkVerdict = kind === "email" ? checkEmail(value) : checkUrl(value);
  const shown = touched ? verdict : null;

  useEffect(() => {
    ref.current?.setCustomValidity(verdict?.severity === "error" ? verdict.message : "");
  }, [verdict]);

  // Form reset puts the default back.
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const onReset = () => queueMicrotask(() => setValue(ref.current?.value ?? ""));
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, []);

  const ok = touched && value.trim() && !verdict && kind === "url";
  const Icon =
    shown?.severity === "error"
      ? AlertCircle
      : shown?.severity === "warning"
        ? AlertTriangle
        : null;

  return (
    <div>
      <div className="relative">
        <input
          ref={ref}
          {...props}
          className={cn(fieldClass, "py-2.5", ok && "pr-20", className)}
          aria-invalid={shown?.severity === "error" ? true : props["aria-invalid"]}
          onChange={(e) => {
            setValue(e.target.value);
            onChange?.(e);
          }}
          onBlur={(e) => {
            setTouched(true);
            onBlur?.(e);
          }}
          spellCheck={false}
          autoComplete="off"
        />
        {ok ? (
          <a
            href={value.trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted hover:text-paper hover:bg-ink-3 absolute top-1/2 right-1.5 inline-flex -translate-y-1/2 items-center gap-1 rounded-md px-2 py-1 text-xs"
            title="Open the link in a new tab to check it loads"
          >
            Open <ArrowUpRight className="size-3" />
          </a>
        ) : null}
      </div>
      {shown && Icon ? (
        <p
          role={shown.severity === "error" ? "alert" : "status"}
          className={cn(
            "mt-1.5 flex items-start gap-1.5 text-xs",
            shown.severity === "error" ? "text-red-400" : "text-amber-300",
          )}
        >
          <Icon className="mt-px size-3.5 shrink-0" />
          {shown.message}
        </p>
      ) : null}
    </div>
  );
}
