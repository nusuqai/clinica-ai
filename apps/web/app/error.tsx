"use client";

import { LoadError } from "@/components/general/load-error";

/** Any page that failed to load: most often the API being restarted. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <LoadError retry={reset} />;
}
