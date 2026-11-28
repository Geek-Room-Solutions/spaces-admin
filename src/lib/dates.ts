const TZ = "Asia/Kolkata";

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", timeZone: TZ });
const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: TZ });
const year = new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: TZ });
const full = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: TZ,
});

/** Parse a date-only string as IST midnight so it never shifts a day across timezones. */
export function toDate(value: string) {
  return new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
}

/** End-of-day for date-only strings, so a one-day event stays live through that day. */
export function toEndDate(value: string) {
  return new Date(value.length === 10 ? `${value}T23:59:59+05:30` : value);
}

export function yearOf(value: string) {
  return year.format(toDate(value));
}

/** "Oct 8 - Oct 31" (same as card chips on the reference platform). */
export function formatShortRange(start: string, end: string) {
  const s = toDate(start);
  const e = toDate(end);
  const from = `${month.format(s)} ${day.format(s)}`;
  const to = `${month.format(e)} ${day.format(e)}`;
  return from === to ? from : `${from} - ${to}`;
}

/** "Oct 9, 2026 – Nov 29, 2026" */
export function formatLongRange(start: string, end: string) {
  const s = full.format(toDate(start));
  const e = full.format(toDate(end));
  return s === e ? s : `${s} – ${e}`;
}
