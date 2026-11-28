/**
 * Text field look shared by every form: soft fill, hairline border, an accent ring on focus and
 * a red edge when `aria-invalid` is set.
 */
export const fieldClass =
  "border-line-strong bg-ink-2 text-paper placeholder:text-subtle hover:border-paper/25 focus:border-orange focus:ring-orange/15 w-full rounded-2xl border px-4 py-3 text-[15px] outline-none transition-[border-color,box-shadow] duration-200 focus:ring-4 aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/15 disabled:bg-ink-3 disabled:text-muted disabled:cursor-not-allowed disabled:hover:border-line-strong" +
  // Organizer console: compact, squarer fields.
  " in-data-[console]:rounded-lg in-data-[console]:bg-ink in-data-[console]:py-2 in-data-[console]:text-sm in-data-[console]:focus:ring-2 in-data-[console]:focus-visible:ring-2";
