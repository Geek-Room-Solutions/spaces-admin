"use client";

import { Check, Loader2 } from "lucide-react";
import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FormState = { error?: string; ok?: boolean; message?: string };
type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const PendingContext = createContext(false);
/** True right after a successful save, until any field changes again. */
const SavedContext = createContext(false);

/** Everything the form would post, as one comparable string. */
function serialize(form: HTMLFormElement) {
  return JSON.stringify(
    [...new FormData(form).entries()].map(([k, v]) =>
      v instanceof File ? [k, v.name, v.size, v.lastModified] : [k, v],
    ),
  );
}

/** Forms with fields a person edits (not one-click buttons like Pause or Remove). */
function editable(form: HTMLFormElement) {
  return Boolean(
    form.querySelector(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]), textarea, select, [role="combobox"], [aria-haspopup]',
    ),
  );
}

/**
 * Small server-action form: submits in a transition (so fields survive errors),
 * optionally confirms first, and shows the action's error or success message.
 */
export function ActionForm({
  action,
  children,
  className,
  confirm,
  resetOnSuccess,
  hidden,
  inlineStatus,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  /** Asks before submitting, for destructive actions. */
  confirm?: string;
  resetOnSuccess?: boolean;
  /** Hidden inputs, e.g. ids. */
  hidden?: Record<string, string>;
  /** Render the status message next to the controls instead of below. */
  inlineStatus?: boolean;
}) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const snapshot = useRef<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
    const form = ref.current;
    // After a save the button reads "Saved" until something actually changes.
    if (state.ok && !resetOnSuccess && form && editable(form)) {
      snapshot.current = serialize(form);
      setSaved(true);
    } else {
      snapshot.current = null;
      setSaved(false);
    }
  }, [state, resetOnSuccess]);

  // Custom pickers update hidden inputs after the event, so compare on the next tick.
  const recheck = () => {
    if (snapshot.current === null) return;
    setTimeout(() => {
      const form = ref.current;
      if (form && snapshot.current !== null) setSaved(serialize(form) === snapshot.current);
    }, 0);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    // Include the clicked button's name/value so one form can offer several actions.
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => run(data));
  };

  return (
    <form
      ref={ref}
      onSubmit={onSubmit}
      onInput={recheck}
      onChange={recheck}
      onClick={recheck}
      onKeyUp={recheck}
      noValidate
      className={cn(inlineStatus && "flex flex-wrap items-center gap-3", className)}
    >
      {hidden
        ? Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))
        : null}
      <PendingContext.Provider value={pending}>
        <SavedContext.Provider value={saved && !pending}>{children}</SavedContext.Provider>
      </PendingContext.Provider>
      <StatusMessage state={state} className={cn(!inlineStatus && "mt-2")} />
    </form>
  );
}

function StatusMessage({ state, className }: { state: FormState; className?: string }) {
  if (state.error) {
    return (
      <p
        role="alert"
        className={cn(
          "animate-[fade-up_0.35s_var(--ease-out-expo)_both] text-[13px] text-red-600 dark:text-red-400",
          className,
        )}
      >
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p
        role="status"
        className={cn(
          "text-success animate-[fade-up_0.35s_var(--ease-out-expo)_both] text-[13px]",
          className,
        )}
      >
        {state.message}
      </p>
    );
  }
  return null;
}

export function SubmitButton({ children, className, ...props }: ComponentProps<typeof Button>) {
  const pending = useContext(PendingContext);
  const saved = useContext(SavedContext);
  // A "Save…" button says "Saved"; any other action keeps its label with a tick.
  const label =
    saved && typeof children === "string" && /^save\b/i.test(children.trim()) ? "Saved" : children;
  return (
    <Button
      type="submit"
      {...props}
      disabled={pending || saved || props.disabled}
      aria-disabled={saved || undefined}
      className={cn(saved && "disabled:opacity-60", className)}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
      {saved && !pending ? <Check className="size-3.5" /> : null}
      {label}
    </Button>
  );
}
