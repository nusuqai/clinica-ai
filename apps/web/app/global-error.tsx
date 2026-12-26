"use client";

import "./globals.css";
import { LoadError } from "@/components/general/load-error";

/** The same, when what every page shares (the clinic's name and logo) didn't load either. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="bg-background font-sans text-foreground antialiased">
        <LoadError retry={reset} />
      </body>
    </html>
  );
}
