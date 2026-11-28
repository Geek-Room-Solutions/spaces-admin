import type { Metadata, Viewport } from "next";
import { Anybody, JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";

import { cn } from "@/lib/utils";

import "./globals.css";

const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
  display: "swap",
});
const anybody = Anybody({
  subsets: ["latin"],
  variable: "--font-anybody",
  axes: ["wdth"],
  display: "swap",
});
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Platform admin", template: "%s · Platform admin | Geek Space" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b0b0c", colorScheme: "dark" };

/**
 * The whole app keeps the organizer console's look: always dark (the `dark` class re-scopes the
 * colour tokens) and its own type. `data-console` switches shared components to their compact
 * console variants.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Font variables live on <html> so portals rendered into <body> (dropdowns) get them too.
    <html
      lang="en"
      className={cn("dark", schibsted.variable, anybody.variable, jetbrains.variable)}
    >
      <body>
        <div
          data-console=""
          className="dark bg-ink text-paper min-h-dvh font-sans [--app-display:var(--font-anybody)] [--app-mono:var(--font-jetbrains)] [--app-sans:var(--font-schibsted)]"
        >
          {children}
        </div>
      </body>
    </html>
  );
}
