"use client";

import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { GoogleIcon } from "@/components/brand/social-icons";
import { useRef, useState } from "react";

import { authErrorBox, authInput, authLabel, authTitle } from "@/components/auth/styles";
import { VerifyEmailNotice } from "@/components/auth/verify-email-notice";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { safeRedirect } from "@/lib/safe-redirect";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

export function AuthForm({
  initialMode,
  redirectTo,
  googleError = false,
}: {
  initialMode: "sign-in" | "sign-up";
  redirectTo: string;
  googleError?: boolean;
}) {
  const destination = safeRedirect(redirectTo);
  const signUpUrl = `/auth?mode=sign-up&redirect=${encodeURIComponent(destination)}`;
  const signInUrl = `/auth?redirect=${encodeURIComponent(destination)}`;
  const isSignUp = initialMode === "sign-up";
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [stage, setStage] = useState<"credentials" | "verify" | "verified">("credentials");
  const [password, setPassword] = useState("");
  const [method, setMethod] = useState<"password" | "otp">("password");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    googleError ? "Could not complete Google sign-in. Please try again or use email." : null,
  );
  const busy = useRef(false);

  function resetCredentials() {
    setStage("credentials");
    setShowPassword(false);
    setPassword("");
    setMethod("password");
    setOtp("");
    setCodeSent(false);
    setError(null);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      if (!isSignUp && method === "otp") {
        if (!codeSent) {
          const result = await authClient.emailOtp.sendVerificationOtp({
            email: email.trim(),
            type: "sign-in",
          });
          if (result.error) throw new Error("Code request failed");
          setCodeSent(true);
          return;
        }
        if (!/^\d{6}$/.test(otp)) {
          setError("Enter the six-digit code from your email.");
          return;
        }
        const result = await authClient.signIn.emailOtp({ email: email.trim(), otp });
        if (result.error) throw new Error("Code sign-in failed");
        setOtp("");
        window.location.assign(destination);
        return;
      }
      if (isSignUp) {
        if (password.length < 12 || password.length > 128) {
          setError("Use a password between 12 and 128 characters.");
          return;
        }
        const result = await authClient.signUp.email({
          email: email.trim(),
          name: name.trim(),
          password,
        });
        if (result.error) throw new Error("Sign-up failed");
        setPassword("");
        setStage("verify");
        return;
      }
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) throw new Error("Sign-in failed");
      setPassword("");
      window.location.assign(destination);
    } catch {
      setError("Could not sign in. Check your details and try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  async function google() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        errorCallbackURL: `/auth?authError=google&redirect=${encodeURIComponent(destination)}`,
      });
      if (result.error) throw new Error("Google sign-in failed");
      // Better Auth performs the provider redirect; a response is not a completed login.
    } catch {
      setError("Google sign-in is unavailable. Try again or use email.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="w-full">
      <p className="text-orange mb-3 text-[11px] font-semibold tracking-[0.16em] uppercase">
        {isSignUp ? "Join the community" : "Your next opportunity awaits"}
      </p>
      <h1 className={authTitle}>{isSignUp ? "Create your account" : "Sign in to Geek Space"}</h1>
      <p className="text-muted mt-2 text-[15px]">
        {isSignUp
          ? "A little curiosity. A whole world of possibilities."
          : "Welcome back. Pick up where you left off."}
      </p>
      <nav
        aria-label="Account"
        className="border-line bg-ink mt-7 grid grid-cols-2 rounded-xl border p-1"
      >
        {[
          { href: signInUrl, label: "Sign in", active: !isSignUp },
          { href: signUpUrl, label: "Create account", active: isSignUp },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={resetCredentials}
            aria-current={item.active ? "page" : undefined}
            className={cn(
              "rounded-lg py-2.5 text-center text-[13px] font-medium transition-all",
              item.active ? "bg-ink-2 text-paper shadow-sm" : "text-muted hover:text-paper",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {stage === "verify" ? (
        <div className="mt-6">
          <VerifyEmailNotice email={email.trim()} onVerified={() => setStage("verified")} />
        </div>
      ) : stage === "verified" ? (
        <p role="status" className="mt-6">
          Email verified.{" "}
          <Link href={signInUrl} onClick={resetCredentials} className="text-orange underline">
            Sign in to continue
          </Link>
          .
        </p>
      ) : (
        <>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={google}
            className="border-line-strong bg-ink-2 mt-6 min-h-12 w-full rounded-xl text-sm"
          >
            <GoogleIcon className="size-[18px]" /> Continue with Google
          </Button>
          <div className="text-muted my-6 flex items-center gap-4 text-[11px]">
            <span className="bg-line h-px flex-1" />
            or continue with email
            <span className="bg-line h-px flex-1" />
          </div>
          <form onSubmit={submit} className="space-y-4" aria-busy={pending}>
            <fieldset disabled={pending} className="space-y-4">
              {isSignUp ? (
                <label className={cn(authLabel, "block")} htmlFor="auth-name">
                  Name
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={authInput}
                  />
                </label>
              ) : null}
              <label className={cn(authLabel, "block")} htmlFor="auth-email">
                Email
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  maxLength={254}
                  readOnly={codeSent}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={authInput}
                />
              </label>
              {method === "password" || isSignUp ? (
                <label className={cn(authLabel, "block")} htmlFor="auth-password">
                  Password
                  <span className="relative block">
                    <input
                      id="auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      aria-describedby={isSignUp ? "auth-password-hint" : undefined}
                      placeholder={isSignUp ? "Create a strong password" : "Enter your password"}
                      required
                      minLength={isSignUp ? 12 : undefined}
                      maxLength={128}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={cn(authInput, "pr-12")}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-subtle hover:text-paper focus-visible:outline-orange absolute top-0 right-1 grid size-12 place-items-center rounded-lg focus-visible:outline-2"
                    >
                      {showPassword ? (
                        <EyeOff className="size-[17px]" />
                      ) : (
                        <Eye className="size-[17px]" />
                      )}
                    </button>
                  </span>
                  {isSignUp ? (
                    <span
                      id="auth-password-hint"
                      className="text-muted mt-2 block text-xs font-normal"
                    >
                      At least 12 characters. Make it uniquely yours.
                    </span>
                  ) : null}
                </label>
              ) : codeSent ? (
                <label className={cn(authLabel, "block")} htmlFor="auth-otp">
                  Email code
                  <input
                    id="auth-otp"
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
              {!isSignUp && method === "password" ? (
                <div className="flex justify-end">
                  <Link
                    href={`/auth/forgot-password?redirect=${encodeURIComponent(destination)}`}
                    className="text-muted hover:text-orange text-xs transition-colors"
                  >
                    Forgot your password?
                  </Link>
                </div>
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
                  : isSignUp
                    ? "Create account"
                    : method === "otp" && !codeSent
                      ? "Send sign-in code"
                      : "Sign in"}
                {!pending ? <ArrowRight className="size-4" /> : null}
              </Button>
            </fieldset>
            {error ? (
              <p role="alert" className={authErrorBox}>
                {error}
              </p>
            ) : null}
            {codeSent ? (
              <p role="status" className="text-muted text-sm">
                If email sign-in is available, check your inbox. Codes expire after five minutes.
              </p>
            ) : null}
          </form>
          {!isSignUp ? (
            <Button
              type="button"
              variant="link"
              className="mt-4 w-full text-[13px]"
              disabled={pending}
              onClick={() => {
                setMethod(method === "password" ? "otp" : "password");
                setShowPassword(false);
                setPassword("");
                setOtp("");
                setCodeSent(false);
                setError(null);
              }}
            >
              {method === "password" ? "Use email code" : "Use password instead"}
            </Button>
          ) : null}
        </>
      )}
      <p className="text-muted mt-7 text-center text-xs leading-relaxed">
        By continuing you agree to the{" "}
        <Link
          href={siteUrl("/legal/terms-and-conditions")}
          className="underline underline-offset-4"
        >
          terms
        </Link>{" "}
        and{" "}
        <Link href={siteUrl("/legal/privacy-policy")} className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </div>
  );
}
