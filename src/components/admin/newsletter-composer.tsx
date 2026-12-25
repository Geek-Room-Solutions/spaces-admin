"use client";

import { Eye, ImagePlus, Loader2, Send, Trash2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  createNewsletterListAction,
  deleteNewsletterListAction,
  previewNewsletterAction,
  sendNewsletterAction,
  uploadNewsletterBannerAction,
  type NewsletterPreview,
} from "@/app/(admin)/actions";
import type { NewsletterList } from "@/lib/api/admin";
import { Checkbox, Field, Input, Panel, Textarea } from "@/components/console/ui";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/utils";

const CONFIRM_WORD = "SEND";
/** The API's limit for one saved list. */
const MAX_LIST_BYTES = 10 * 1024 * 1024;

/**
 * Write the newsletter (banner, subject, message, optional button), pick the audience
 * (subscribers and/or saved lists, imported once from a CSV), preview the real email with its
 * recipient count, then type SEND.
 * Any edit after a preview makes it stale, so what is sent is always what was previewed.
 */
export function NewsletterComposer({
  subscribers,
  lists,
}: {
  subscribers: number;
  lists: NewsletterList[];
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [draftToken, setDraftToken] = useState("");
  const [banner, setBanner] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [listName, setListName] = useState("");
  const [listFile, setListFile] = useState<File>();
  const [listConsent, setListConsent] = useState(false);
  const [listNote, setListNote] = useState("");
  const [preview, setPreview] = useState<NewsletterPreview>();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState<"" | "banner" | "preview" | "send" | "list">("");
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

  async function saveList() {
    setError("");
    setListNote("");
    if (!listFile) return setError("Choose a CSV file to save.");
    if (listFile.size > MAX_LIST_BYTES) return setError("Keep each CSV under 10 MB.");
    if (listName.trim().length < 2) return setError("Name the list first.");
    if (!listConsent) return setError("Confirm that everyone in the CSV agreed to get emails.");
    const data = new FormData();
    data.set("name", listName.trim());
    data.set("confirmImports", "on");
    data.set("file", listFile);
    setBusy("list");
    const result = await createNewsletterListAction(data);
    setBusy("");
    if (result.error || !result.data) return setError(result.error ?? "Couldn't save the list.");
    setPicked((p) => [...p, result.data!.list.id]);
    setListName("");
    setListFile(undefined);
    setListConsent(false);
    setListNote(result.message ?? "List saved");
    stale();
    router.refresh();
  }

  async function deleteList(list: NewsletterList) {
    if (!window.confirm(`Delete the list "${list.name}" (${list.contacts} contacts)?`)) return;
    const result = await deleteNewsletterListAction(list.id);
    if (result.error) return setError(result.error);
    setPicked((p) => p.filter((id) => id !== list.id));
    stale();
    router.refresh();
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
            <Checkbox
              name="trackEngagement"
              label="Track opens and clicks"
              hint="See how many people opened the email and clicked its links in Sent newsletters. Links go through a tracking address first."
            />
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
              <p className="text-paper text-sm font-medium">Saved lists</p>
              {lists.length ? (
                <ul className="mt-2 space-y-2">
                  {lists.map((l) => (
                    <li key={l.id} className="flex items-start justify-between gap-3">
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          name="lists"
                          value={l.id}
                          checked={picked.includes(l.id)}
                          onChange={(e) =>
                            setPicked((p) =>
                              e.target.checked ? [...p, l.id] : p.filter((id) => id !== l.id),
                            )
                          }
                          className="accent-orange mt-0.5 size-4 shrink-0"
                        />
                        <span>
                          <span className="text-paper block text-sm">
                            {l.name} ({formatNumber(l.contacts)})
                          </span>
                          <span className="text-subtle block text-xs">
                            Added {new Date(l.createdAt).toLocaleDateString("en-IN")}
                            {l.createdBy ? ` by ${l.createdBy}` : ""}
                          </span>
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => deleteList(l)}
                        className="text-subtle hover:text-paper p-1"
                        aria-label={`Delete ${l.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-subtle mt-1 text-xs">No saved lists yet. Import one below.</p>
              )}
            </div>
            <div className="border-line space-y-3 rounded-lg border p-3">
              <p className="text-paper text-sm font-medium">Import a new list</p>
              <Input
                aria-label="List name"
                placeholder="List name, e.g. Past registrants 2026"
                maxLength={80}
                value={listName}
                onChange={(e) => setListName(e.target.value)}
              />
              <label className="border-line-strong text-muted hover:text-paper inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                <Upload className="size-4" />
                {listFile ? listFile.name : "Choose CSV"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  onChange={(e) => setListFile(e.target.files?.[0])}
                />
              </label>
              <p className="text-subtle text-xs">
                Up to 10 MB (about 100,000 rows). Needs an &quot;email&quot; column; a
                &quot;name&quot; column is fine too.
              </p>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={listConsent}
                  onChange={(e) => setListConsent(e.target.checked)}
                  className="accent-orange mt-0.5 size-4 shrink-0"
                />
                <span>
                  <span className="text-paper block text-sm">
                    Everyone in this CSV agreed to get emails from Geek Room
                  </span>
                  <span className="text-subtle block text-xs">
                    Only past newsletter lists or event registrants who opted in. Never bought or
                    scraped lists. Anyone who unsubscribed stays unsubscribed.
                  </span>
                </span>
              </label>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  onClick={saveList}
                  disabled={!!busy}
                >
                  {busy === "list" ? <Loader2 className="size-4 animate-spin" /> : null}
                  Save list
                </Button>
                {listNote ? <span className="text-xs text-emerald-400">{listNote}</span> : null}
              </div>
            </div>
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
                  <dt className="text-subtle text-xs">From lists</dt>
                  <dd className="text-paper text-2xl font-semibold">
                    {formatNumber(preview.imported)}
                  </dd>
                </div>
              </dl>
              <p className="text-subtle mt-3 text-xs">
                Skipped people unsubscribed, said no, or their address bounced.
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
