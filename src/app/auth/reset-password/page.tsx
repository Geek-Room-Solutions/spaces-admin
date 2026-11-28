import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { safeRedirect } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Reset Password", robots: { index: false } };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  // Recovery requires the email OTP flow; ignore legacy provider token/error parameters.
  const { redirect: target } = await searchParams;
  const redirectTo = safeRedirect(typeof target === "string" ? target : undefined);
  return (
    <AuthShell>
      <ResetPasswordForm redirectTo={redirectTo} />
    </AuthShell>
  );
}
