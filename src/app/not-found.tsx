import { ArrowLeft } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <p className="text-orange font-mono text-sm">404</p>
      <h1 className="text-paper mt-3 text-2xl font-semibold tracking-[-0.02em]">
        This page doesn&apos;t exist.
      </h1>
      <p className="text-muted mt-2 max-w-md text-sm leading-relaxed">
        It may have moved, or you may not have access to it.
      </p>
      <ButtonLink href="/" variant="ghost" size="sm" className="mt-6">
        <ArrowLeft className="size-4" /> Back to the console
      </ButtonLink>
    </main>
  );
}
