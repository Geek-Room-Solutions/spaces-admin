/** Plain format checks behind the console's self-checking link and email fields. No I/O. */

export type Severity = "error" | "warning" | "info";

export type LinkVerdict = { severity: Severity; message: string } | null;

const PRIVATE_HOST =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/i;

/**
 * What's wrong with a link people will click, or null when it looks fine. Format only: whether
 * the page actually loads is checked separately, in the browser.
 */
export function checkUrl(raw: string | null | undefined): LinkVerdict {
  const value = (raw ?? "").trim();
  if (!value) return null;
  if (/\s/.test(value)) return { severity: "error", message: "Links can't contain spaces." };
  if (/^h?t?t?p?s?:?\/\/?$/i.test(value))
    return { severity: "error", message: "Link is incomplete." };
  if (/^(htp|htps|hhtp|htttp|https?\/\/|https?:\/[^/])/i.test(value))
    return { severity: "error", message: "The https:// at the start is mistyped." };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(value))
    return { severity: "error", message: "Start the link with https://" };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { severity: "error", message: "This isn't a valid link." };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:")
    return { severity: "error", message: "Use a web link (https://…)." };
  if (PRIVATE_HOST.test(url.hostname))
    return { severity: "error", message: "This link only works on your own computer." };
  if (!url.hostname.includes(".") || /\.$/.test(url.hostname) || /\.\./.test(url.hostname))
    return { severity: "error", message: "The domain looks incomplete." };
  if (/^w{4,}\./i.test(url.hostname))
    return { severity: "error", message: "Check the domain: it has too many w's." };
  if (/[.,;:)\]]$/.test(value))
    return {
      severity: "warning",
      message: "Ends with punctuation that was probably copied by mistake.",
    };
  if (url.protocol === "http:")
    return { severity: "warning", message: "Use https:// so browsers don't warn people." };
  if (
    /docs\.google\.com\/(document|spreadsheets|presentation|forms)\//.test(value) &&
    /\/edit\b/.test(url.pathname)
  )
    return {
      severity: "warning",
      message: "This is a Google edit link. Share a view link unless people should edit it.",
    };
  return null;
}

/** Same checks for something typed into an email field. */
export function checkEmail(raw: string | null | undefined): LinkVerdict {
  const value = (raw ?? "").trim();
  if (!value) return null;
  if (/\s/.test(value))
    return { severity: "error", message: "Email addresses can't contain spaces." };
  if (!/^[^@]+@[^@]+\.[a-z]{2,}$/i.test(value))
    return { severity: "error", message: "This doesn't look like an email address." };
  return null;
}
