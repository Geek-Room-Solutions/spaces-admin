import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { safeRedirect } from "@/lib/safe-redirect";

export function ForgotPasswordForm({ redirectTo }: { redirectTo?: string }) {
  return <ResetPasswordForm redirectTo={safeRedirect(redirectTo)} />;
}
