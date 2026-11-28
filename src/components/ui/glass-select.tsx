"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import {
  Children,
  Fragment,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ComponentProps,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

type Option = { value: string; label: string; node: ReactNode; disabled: boolean };

/** Text of an option's children, for search, type-ahead and the closed trigger. */
function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Reads `<option>` children (through arrays, fragments and conditionals) into plain options. */
function readOptions(children: ReactNode): Option[] {
  const out: Option[] = [];
  const walk = (nodes: ReactNode) =>
    Children.forEach(nodes, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment)
        return walk((child as ReactElement<{ children?: ReactNode }>).props.children);
      if (child.type !== "option") return;
      const props = (child as ReactElement<ComponentProps<"option">>).props;
      const label = textOf(props.children);
      out.push({
        value: props.value === undefined ? label : String(props.value),
        label,
        node: props.children,
        disabled: !!props.disabled,
      });
    });
  walk(children);
  return out;
}

export type GlassSelectProps = Omit<
  ComponentProps<"select">,
  "multiple" | "size" | "value" | "defaultValue"
> & {
  value?: string | number;
  defaultValue?: string | number;
  /** Classes for the trigger (field look). */
  className?: string;
  /** Show a search box; defaults to on for long lists. */
  searchable?: boolean;
  /** "field" for form inputs; "plain" for compact pills and inline sorts styled by `className`. */
  variant?: "field" | "plain";
};

const SEARCH_THRESHOLD = 10;

/**
 * The platform's dropdown: a glass panel in the same language as the navbar menus, in place of
 * the browser's native list. A visually hidden native <select> carries the name, value, required
 * and form behaviour, so it posts with forms, resets with them and reads like one in FormData;
 * `onChange` receives that element as `target` / `currentTarget`, like a native change.
 */
export function GlassSelect({
  children,
  className,
  value: controlled,
  defaultValue,
  onChange,
  disabled,
  required,
  name,
  form,
  id,
  searchable,
  variant = "field",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: GlassSelectProps) {
  const options = useMemo(() => readOptions(children), [children]);
  const first = options.find((o) => !o.disabled)?.value ?? options[0]?.value ?? "";
  // Like a native select: the default, else the first enabled option.
  const initial = defaultValue !== undefined ? String(defaultValue) : first;
  const [own, setOwn] = useState(initial);
  const value = controlled !== undefined ? String(controlled) : own;

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState("");
  const [rect, setRect] = useState<{
    left: number;
    width: number;
    top?: number;
    bottom?: number;
    maxHeight: number;
  } | null>(null);
  const [theme, setTheme] = useState<{ dark: boolean; font: string }>({ dark: false, font: "" });

  const trigger = useRef<HTMLButtonElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();
  const autoId = useId();
  const triggerId = id ?? autoId;

  const showSearch = searchable ?? options.length > SEARCH_THRESHOLD;
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const selected = options.find((o) => o.value === value);

  // Form reset (e.g. after a successful submit) restores the default, like a native select.
  useEffect(() => {
    const el = native.current?.form;
    if (!el || controlled !== undefined) return;
    const onReset = () => setOwn(initial);
    el.addEventListener("reset", onReset);
    return () => el.removeEventListener("reset", onReset);
  }, [initial, controlled]);

  const place = useCallback(() => {
    const t = trigger.current;
    if (!t) return;
    const r = t.getBoundingClientRect();
    const gap = 8;
    const below = window.innerHeight - r.bottom - gap - 12;
    const above = r.top - gap - 12;
    const up = below < 220 && above > below;
    setRect({
      left: r.left,
      width: r.width,
      ...(up ? { bottom: window.innerHeight - r.top + gap } : { top: r.bottom + gap }),
      maxHeight: Math.max(160, Math.min(360, up ? above : below)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // The panel lives in <body>; carry the console's forced dark palette and type with it.
    const t = trigger.current;
    if (t) setTheme({ dark: !!t.closest(".dark"), font: getComputedStyle(t).fontFamily });
    const onMove = () => place();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, place]);

  const close = useCallback((focus = true) => {
    setOpen(false);
    setQuery("");
    if (focus) trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (trigger.current?.contains(target) || list.current?.parentElement?.contains(target))
        return;
      close(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, close]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const openList = () => {
    if (disabled) return;
    setOpen(true);
    const i = options.findIndex((o) => o.value === value);
    setActive(i >= 0 ? i : options.findIndex((o) => !o.disabled));
    if (showSearch) requestAnimationFrame(() => search.current?.focus());
  };

  const choose = (option: Option) => {
    if (option.disabled) return;
    const el = native.current;
    if (controlled === undefined) setOwn(option.value);
    if (el) {
      el.value = option.value;
      onChange?.({ target: el, currentTarget: el } as ChangeEvent<HTMLSelectElement>);
    }
    close();
  };

  const move = (from: number, step: 1 | -1) => {
    if (!shown.length) return -1;
    let i = from;
    for (let n = 0; n < shown.length; n++) {
      i = (i + step + shown.length) % shown.length;
      if (!shown[i]!.disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => move(a, e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setActive(e.key === "Home" ? move(-1, 1) : move(shown.length, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = shown[active];
      if (option) choose(option);
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      close(false);
    } else if (!showSearch && e.key.length === 1 && /\S/.test(e.key)) {
      // Type-ahead: jump to the next option starting with what was typed.
      const now = Date.now();
      typed.current.text = now - typed.current.at < 700 ? typed.current.text + e.key : e.key;
      typed.current.at = now;
      const t = typed.current.text.toLowerCase();
      const i = shown.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(t));
      if (i >= 0) setActive(i);
    }
  };

  const panel =
    open && rect
      ? createPortal(
          <div
            className={cn(theme.dark && "dark", "fixed z-[100]")}
            style={{
              left: rect.left,
              width: Math.max(rect.width, 200),
              top: rect.top,
              bottom: rect.bottom,
              fontFamily: theme.font || undefined,
            }}
          >
            <div className="glass-strong glass-menu animate-[fade-up_0.3s_var(--ease-out-expo)_both] overflow-hidden rounded-[20px] p-1.5 in-data-[console]:rounded-xl">
              {showSearch ? (
                <div className="border-line mb-1 flex items-center gap-2 border-b px-2.5 pb-2">
                  <Search className="text-subtle size-4 shrink-0" />
                  <input
                    ref={search}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setActive(0);
                    }}
                    onKeyDown={onKeyDown}
                    placeholder="Search…"
                    aria-label="Search options"
                    aria-controls={listId}
                    className="text-paper placeholder:text-subtle w-full bg-transparent py-1.5 text-sm outline-none"
                  />
                </div>
              ) : null}
              <ul
                ref={list}
                id={listId}
                role="listbox"
                aria-labelledby={ariaLabelledBy}
                aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? undefined)}
                className="overflow-y-auto overscroll-contain"
                style={{ maxHeight: rect.maxHeight - (showSearch ? 48 : 0) }}
              >
                {shown.length ? (
                  shown.map((o, i) => {
                    const isSelected = o.value === value;
                    return (
                      <li
                        key={`${o.value}-${i}`}
                        id={`${listId}-${i}`}
                        data-index={i}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={o.disabled || undefined}
                        onPointerMove={() => !o.disabled && setActive(i)}
                        onClick={() => choose(o)}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                          o.disabled
                            ? "text-subtle cursor-default"
                            : i === active
                              ? "bg-ink-3 text-paper"
                              : "text-paper",
                        )}
                      >
                        <span className="min-w-0 flex-1">{o.node}</span>
                        {isSelected && !o.disabled ? (
                          <Check className="text-orange size-4 shrink-0" />
                        ) : null}
                      </li>
                    );
                  })
                ) : (
                  <li className="text-subtle px-3 py-2.5 text-sm">No matches</li>
                )}
              </ul>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className={cn("relative", variant === "plain" && "inline-flex")}>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={
          open && active >= 0 && !showSearch ? `${listId}-${active}` : undefined
        }
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          variant === "field"
            ? [
                "border-line-strong bg-ink-2 text-paper hover:border-paper/25 focus-visible:border-orange focus-visible:ring-orange/15 disabled:bg-ink-3 disabled:text-muted in-data-[console]:bg-ink flex w-full items-center gap-2 rounded-2xl border px-4 py-2.5 text-left text-[15px] transition-[border-color,box-shadow] duration-200 outline-none focus-visible:ring-4 disabled:cursor-not-allowed in-data-[console]:rounded-lg in-data-[console]:py-2 in-data-[console]:text-sm in-data-[console]:focus:ring-2 in-data-[console]:focus-visible:ring-2 aria-[invalid=true]:border-red-500",
                open && "border-orange ring-orange/15 ring-4",
              ]
            : "focus-visible:ring-orange/30 inline-flex cursor-pointer items-center gap-1.5 text-left outline-none focus-visible:ring-2",
          className,
        )}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            variant === "field" && "flex-1",
            variant === "field" && (!selected || selected.disabled) && "text-subtle",
          )}
        >
          {selected ? selected.node : " "}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 opacity-60 transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>
      {/* The real form control: posts, validates and resets with the form. */}
      <select
        ref={native}
        name={name}
        form={form}
        required={required}
        disabled={disabled}
        value={value}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
        {...rest}
      >
        {options.map((o, i) => (
          <option key={`${o.value}-${i}`} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      {panel}
    </div>
  );
}
