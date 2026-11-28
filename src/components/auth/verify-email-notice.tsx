"use client";

import { MailWarning } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { authErrorBox, authInput, authLabel } from "@/components/auth/styles";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function VerifyEmailNotice({
  email,
  reason = "Organizer invites and shared access apply once it's confirmed.",
  onVerified,
}: {
  email: string;
  reason?: string;
  onVerified?: () => void;
}) {
  const router = useRouter();
  const [otp, setOtp] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [verified, setVerified] = useState(false);
  const busy = useRef(false);

  async function run(verify: boolean) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    setMessage("");
    try {
      if (verify && !/^\d{6}$/.test(otp)) {
        setError("Enter the six-digit code from your email.");
        return;
      }
      const result = verify
        ? await authClient.emailOtp.verifyEmail({ email, otp })
        : await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) throw new Error("Verification failed");
      if (verify) {
        setOtp("");
        setVerified(true);
        setMessage("Email verified.");
        onVerified?.();
        router.refresh();
      } else {
        setMessage(
          "If this address needs verification, check your inbox for a code. Codes expire after five minutes.",
        );
      }
    } catch {
      setError(
        verify
          ? "Could not verify this code. It may be invalid or expired; try again or request a new code."
          : "Could not request a verification code. Please try again later.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="border-line bg-ink/60 space-y-4 rounded-2xl border p-5">
      <div className="flex gap-3">
        <span className="bg-orange-soft grid size-10 shrink-0 place-items-center rounded-xl">
          <MailWarning className="text-orange size-5" />
        </span>
        <div className="text-sm">
          <p className="text-paper font-semibold">Confirm your email address</p>
          <p className="text-muted mt-1">{reason}</p>
          <p className="text-muted mt-1">Enter the code emailed to {email}.</p>
        </div>
      </div>
      {!verified ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            return run(true);
          }}
          aria-busy={pending}
        >
          <fieldset disabled={pending} className="space-y-3">
            <label htmlFor="verification-otp" className={authLabel}>
              Verification code
              <input
                id="verification-otp"
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                minLength={6}
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className={authInput}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="accent"
                className="flex-1 rounded-xl"
                disabled={pending}
              >
                Verify email
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="rounded-xl"
                disabled={pending}
                onClick={() => run(false)}
              >
                Resend code
              </Button>
            </div>
          </fieldset>
        </form>
      ) : null}
      {message ? (
        <p role="status" className="text-muted text-sm">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className={authErrorBox}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
