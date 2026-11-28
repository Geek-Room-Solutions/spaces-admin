"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, KeyRound, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { authErrorBox, authInput, authLabel, authTitle } from "@/components/auth/styles";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { safeRedirect } from "@/lib/safe-redirect";

/** Recovery uses only the documented email-OTP APIs, never a URL token or privileged password setter. */
export function ResetPasswordForm({
  redirectTo,
  title = "Reset your password",
}: {
  redirectTo?: string;
  title?: string;
}) {
  const destination = safeRedirect(redirectTo);
  const [stage, setStage] = useState<"email" | "code" | "password" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      if (stage === "email") {
        const result = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
        if (result.error) throw new Error("Recovery request failed");
        setStage("code");
      } else if (stage === "code") {
        if (!/^\d{6}$/.test(otp)) {
          setError("Enter the six-digit code from your email.");
          return;
        }
        const result = await authClient.emailOtp.checkVerificationOtp({
          email: email.trim(),
          otp,
          type: "forget-password",
        });
        if (result.error) throw new Error("Code verification failed");
        setStage("password");
      } else if (stage === "password") {
        if (password.length < 12 || password.length > 128) {
          setError("Use a password between 12 and 128 characters.");
          return;
        }
        if (password !== confirmPassword) {
          setError("Passwords do not match.");
          return;
        }
        // Preflight does not authorize this locally: the server validates and consumes the OTP here.
        const result = await authClient.emailOtp.resetPassword({
          email: email.trim(),
          otp,
          password,
        });
        if (result.error) throw new Error("Password reset failed");
        setPassword("");
        setConfirmPassword("");
        setOtp("");
        setStage("done");
      }
    } catch {
      setError(
        stage === "email"
          ? "Could not request recovery. Please try again later."
          : "Could not reset your password. The code may be invalid or expired. Try again or request a new code.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="w-full">
      <span className="bg-orange-soft text-orange mb-5 grid size-12 place-items-center rounded-2xl">
        <KeyRound className="size-5" strokeWidth={1.6} />
      </span>
      <h1 className={authTitle}>{title}</h1>
      {stage !== "done" ? (
        <ol aria-label="Recovery progress" className="mt-6 mb-7 grid grid-cols-3 gap-2">
          {["Email", "Code", "New password"].map((label, index) => {
            const active = index <= ["email", "code", "password"].indexOf(stage);
            return (
              <li
                key={label}
                aria-current={
                  index === ["email", "code", "password"].indexOf(stage) ? "step" : undefined
                }
                className={
                  active ? "text-orange text-[11px] font-medium" : "text-subtle text-[11px]"
                }
              >
                <span
                  className={`mb-2 block h-1 rounded-full ${active ? "bg-orange" : "bg-line"}`}
                />
                {label}
              </li>
            );
          })}
        </ol>
      ) : null}
      {stage === "done" ? (
        <p
          role="status"
          className="bg-success-soft text-paper mt-5 flex items-start gap-3 rounded-2xl p-4 text-sm leading-relaxed"
        >
          <Check className="text-success mt-0.5 size-4 shrink-0" />
          Password reset. Sign in with your new password to continue.
        </p>
      ) : (
        <>
          <p className="text-muted mt-2 text-sm">
            If an account exists for this email, you can use a recovery code to reset or set its
            password. Codes expire after five minutes.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4" aria-busy={pending}>
            <fieldset disabled={pending} className="space-y-4">
              {stage === "email" ? (
                <label htmlFor="reset-email" className={authLabel}>
                  Email
                  <input
                    id="reset-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    maxLength={254}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={authInput}
                  />
                </label>
              ) : (
                <p className="text-muted text-sm">Recovery for {email.trim()}</p>
              )}
              {stage === "code" ? (
                <label htmlFor="reset-otp" className={authLabel}>
                  Recovery code
                  <input
                    id="reset-otp"
                    name="otp"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    minLength={6}
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className={authInput}
                  />
                </label>
              ) : null}
              {stage === "password" ? (
                <>
                  <label htmlFor="reset-password" className={authLabel}>
                    New password
                    <input
                      id="reset-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={12}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={authInput}
                    />
                  </label>
                  <label htmlFor="reset-confirm-password" className={authLabel}>
                    Confirm new password
                    <input
                      id="reset-confirm-password"
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={12}
                      maxLength={128}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className={authInput}
                    />
                  </label>
                </>
              ) : null}
              <Button
                type="submit"
                variant="accent"
                className="min-h-12 w-full rounded-xl"
                disabled={pending}
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : null}
                {pending
                  ? "Please wait…"
                  : stage === "email"
                    ? "Send recovery code"
                    : stage === "code"
                      ? "Verify recovery code"
                      : "Reset password"}
                {!pending ? <ArrowRight className="size-4" /> : null}
              </Button>
              {stage !== "email" ? (
                <Button
                  type="button"
                  variant="link"
                  className="w-full text-xs"
                  disabled={pending}
                  onClick={() => {
                    setStage("email");
                    setOtp("");
                    setPassword("");
                    setConfirmPassword("");
                    setError(null);
                  }}
                >
                  Request a new code or change email
                </Button>
              ) : null}
            </fieldset>
          </form>
        </>
      )}
      {error ? (
        <p role="alert" className={`${authErrorBox} mt-4`}>
          {error}
        </p>
      ) : null}
      <Link
        href={`/auth?redirect=${encodeURIComponent(destination)}`}
        className="text-muted hover:text-orange mt-7 inline-flex items-center gap-2 text-[13px] transition-colors"
      >
        <ArrowLeft className="size-3.5" /> Back to sign in
      </Link>
    </div>
  );
}
