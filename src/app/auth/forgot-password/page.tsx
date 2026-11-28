import type { Metadata } from "next";

import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { safeRedirect } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Forgot Password", robots: { index: false } };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string | string[] }>;
}) {
  const { redirect: target } = await searchParams;
  const redirectTo = safeRedirect(typeof target === "string" ? target : undefined);
  return (
    <AuthShell>
      <ForgotPasswordForm redirectTo={redirectTo} />
    </AuthShell>
  );
}
