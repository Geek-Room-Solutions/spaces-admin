"use client";

import { Eye, ImagePlus, Loader2, Send, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  previewNewsletterAction,
  sendNewsletterAction,
  uploadNewsletterBannerAction,
  type NewsletterPreview,
} from "@/app/(admin)/actions";
import { Checkbox, Field, Input, Panel, Textarea } from "@/components/console/ui";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/utils";

const CONFIRM_WORD = "SEND";

/**
 * Write the newsletter (banner, subject, message, optional button), pick the audience
 * (subscribers and/or a CSV), preview the real email with its recipient count, then type SEND.
 * Any edit after a preview makes it stale, so what is sent is always what was previewed.
 */
export function NewsletterComposer({ subscribers }: { subscribers: number }) {
  const form = useRef<HTMLFormElement>(null);
  const [draftToken, setDraftToken] = useState("");
  const [banner, setBanner] = useState("");
  const [csv, setCsv] = useState("");
  const [csvName, setCsvName] = useState("");
  const [preview, setPreview] = useState<NewsletterPreview>();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState<"" | "banner" | "preview" | "send">("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  // Client-only: a random token rendered on the server would not match after hydration.
  useEffect(() => setDraftToken(crypto.randomUUID()), []);

  function stale() {
    setPreview(undefined);
    setTyped("");
    setDraftToken(crypto.randomUUID());
    setError("");
    setDone("");
  }

  async function uploadBanner(file: File | undefined) {
    if (!file) return;
    stale();
    setBusy("banner");
    const data = new FormData();
    data.append("file", file);
    const result = await uploadNewsletterBannerAction(data);
    setBusy("");
    if (result.error || !result.data) return setError(result.error ?? "Upload failed.");
    setBanner(result.data.url);
  }

  async function readCsv(file: File | undefined) {
    stale();
    if (!file) return;
    if (file.size > 900_000) return setError("Keep the CSV under 900 KB (about 20,000 rows).");
    setCsv(await file.text());
    setCsvName(file.name);
  }

  async function runPreview() {
    if (!form.current?.reportValidity()) return;
    setBusy("preview");
    setError("");
    const result = await previewNewsletterAction(new FormData(form.current));
    setBusy("");
    if (result.error || !result.data) return setError(result.error ?? "Preview failed.");
    setPreview(result.data);
  }

  async function send() {
    if (!form.current || !preview) return;
    const data = new FormData(form.current);
    data.set("confirmationToken", preview.preview.confirmationToken);
    data.set("confirmEmail", "on");
    setBusy("send");
    const result = await sendNewsletterAction(data);
    setBusy("");
    if (result.error) return setError(result.error);
    setPreview(undefined);
    setTyped("");
    setDraftToken(crypto.randomUUID());
    setDone(result.message ?? "Queued");
  }

  const p = preview?.preview;
  const blocked =
    p?.blocked || (p && p.eligible === 0 ? "Nobody in this audience can get marketing email." : "");

  return (
    <form
      ref={form}
      onChange={stale}
      onSubmit={(e) => e.preventDefault()}
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
    >
      <input type="hidden" name="draftToken" value={draftToken} />
      <input type="hidden" name="bannerUrl" value={banner} />
      <input type="hidden" name="csv" value={csv} />

      <div className="space-y-6">
        <Panel title="Email" description="Plain text. Line breaks are kept.">
          <div className="space-y-4">
            <Field
              label="Banner"
              hint="Shown at the top of the email. 1200×630 works best, the same size as a social preview."
            >
              {banner ? (
                <div className="border-line relative overflow-hidden rounded-lg border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={banner} alt="Banner preview" className="block w-full" />
                  <button
                    type="button"
                    onClick={() => {
                      setBanner("");
                      stale();
                    }}
                    className="bg-ink/80 text-paper absolute top-2 right-2 rounded-full p-1.5"
                    aria-label="Remove banner"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <label className="border-line-strong text-muted hover:text-paper flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-sm">
                  {busy === "banner" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ImagePlus className="size-4" />
                  )}
                  Upload banner image (optional)
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => uploadBanner(e.target.files?.[0])}
                  />
                </label>
              )}
              {banner ? null : (
                <Input
                  aria-label="Or paste an image link"
                  placeholder="…or paste an image link (https://)"
                  className="mt-2"
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v.startsWith("https://")) {
                      stale();
                      setBanner(v);
                    }
                  }}
                />
              )}
            </Field>
            <Field label="Subject" htmlFor="nl-subject" required>
              <Input id="nl-subject" name="subject" required minLength={3} maxLength={140} />
            </Field>
            <Field label="Message" htmlFor="nl-message" required>
              <Textarea
                id="nl-message"
                name="message"
                required
                minLength={5}
                maxLength={5000}
                rows={10}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
              <Field
                label="Button link"
                htmlFor="nl-action"
                hint="Optional. Must start with https://"
              >
                <Input id="nl-action" name="actionUrl" type="url" placeholder="https://" />
              </Field>
              <Field label="Button text" htmlFor="nl-label">
                <Input id="nl-label" name="actionLabel" maxLength={40} placeholder="Learn more" />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Who gets it">
          <div className="space-y-4">
            <Checkbox
              name="subscribers"
              defaultChecked
              label={`Newsletter subscribers (${formatNumber(subscribers)})`}
              hint="Everyone on Spaces who said yes to Geek Room emails."
            />
            <div>
              <label className="border-line-strong text-muted hover:text-paper inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                <Upload className="size-4" />
                {csvName ? "Replace CSV" : "Import CSV"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => readCsv(e.target.files?.[0])}
                />
              </label>
              {csvName ? (
                <span className="text-subtle ml-3 text-xs">
                  {csvName}{" "}
                  <button
                    type="button"
                    className="text-orange underline"
                    onClick={() => {
                      setCsv("");
                      setCsvName("");
                      stale();
                    }}
                  >
                    remove
                  </button>
                </span>
              ) : null}
              <p className="text-subtle mt-2 text-xs">
                One address per row, with an &quot;email&quot; column (a &quot;name&quot; column is
                fine too). Duplicates and Spaces subscribers are counted once.
              </p>
            </div>
            {csv ? (
              <Checkbox
                name="confirmImports"
                label="Everyone in this CSV agreed to get emails from Geek Room"
                hint="Only past newsletter lists or event registrants who opted in. Never bought or scraped lists. Anyone who unsubscribed before stays unsubscribed."
              />
            ) : null}
          </div>
        </Panel>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="subtle" onClick={runPreview} disabled={!!busy}>
            {busy === "preview" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Eye className="size-4" />
            )}
            Preview
          </Button>
          {error ? (
            <p role="alert" className="text-sm text-red-400">
              {error}
            </p>
          ) : null}
          {done ? (
            <p role="status" className="text-sm text-emerald-400">
              {done}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        {p ? (
          <>
            <Panel title="Recipients">
              <dl className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <dt className="text-subtle text-xs">Gets the email</dt>
                  <dd className="text-paper text-2xl font-semibold">{formatNumber(p.eligible)}</dd>
                </div>
                <div>
                  <dt className="text-subtle text-xs">Skipped</dt>
                  <dd className="text-paper text-2xl font-semibold">{formatNumber(p.excluded)}</dd>
                </div>
                <div>
                  <dt className="text-subtle text-xs">From CSV</dt>
                  <dd className="text-paper text-2xl font-semibold">
                    {formatNumber(preview.imported)}
                  </dd>
                </div>
              </dl>
              <p className="text-subtle mt-3 text-xs">
                Skipped people unsubscribed, said no, or their address bounced.
                {preview.invalid
                  ? ` ${formatNumber(preview.invalid)} CSV rows weren't valid addresses and were ignored.`
                  : ""}
              </p>
            </Panel>
            {p.previews[0] ? (
              <iframe
                title="Email preview"
                srcDoc={p.previews[0].html}
                sandbox=""
                className="border-line h-[860px] w-full rounded-xl border bg-white"
              />
            ) : null}
            <Panel title="Send">
              {blocked ? (
                <p className="text-sm text-red-400">{blocked}</p>
              ) : (
                <div className="space-y-3">
                  <p className="text-muted text-sm">
                    Type <strong className="text-paper">{CONFIRM_WORD}</strong> to email{" "}
                    {formatNumber(p.eligible)} {p.eligible === 1 ? "person" : "people"}. This
                    can&apos;t be undone.
                  </p>
                  <div className="flex gap-3">
                    <Input
                      aria-label={`Type ${CONFIRM_WORD} to confirm`}
                      value={typed}
                      onChange={(e) => {
                        e.stopPropagation();
                        setTyped(e.target.value);
                      }}
                      className="max-w-40"
                    />
                    <Button
                      type="button"
                      variant="accent"
                      disabled={typed !== CONFIRM_WORD || !!busy}
                      onClick={send}
                    >
                      {busy === "send" ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Send newsletter
                    </Button>
                  </div>
                </div>
              )}
            </Panel>
          </>
        ) : (
          <div className="border-line-strong text-subtle grid h-full min-h-60 place-items-center rounded-xl border border-dashed p-6 text-center text-sm">
            Press Preview to see the email exactly as people will get it, and how many will get it.
          </div>
        )}
      </div>
    </form>
  );
}
