import type { ReactNode } from "react";
import { SCREENS, type Screen } from "@/lib/website/screens";
import { cn } from "@/lib/utils";

/**
 * CSS that hides a copy on each screen size. The same widths as the image
 * settings and the editor's preview: a phone below 768px, a tablet below 1024px.
 */
const OFF: Record<Screen, string> = {
  desktop: "lg:hidden",
  tablet: "md:max-lg:hidden",
  phone: "max-md:hidden",
};

/** One look of a section, shown only on the screen sizes in `on`. */
export function ScreenCopy({ on, children }: { on: Screen[]; children: ReactNode }) {
  if (SCREENS.every((s) => on.includes(s))) return <>{children}</>;
  // "contents" adds no box, so a sticky header inside still sticks.
  return (
    <div
      className={cn(
        "contents",
        SCREENS.filter((s) => !on.includes(s)).map((s) => OFF[s])
      )}
    >
      {children}
    </div>
  );
}

/**
 * Scrolls to an anchor of the page. A section can be in the page twice, once
 * for each screen size; the one shown is the one to go to.
 */
export function goToAnchor(id: string): boolean {
  const all = [...document.querySelectorAll<HTMLElement>(`[id="${CSS.escape(id)}"]`)];
  const shown = all.find((el) => el.getClientRects().length > 0) ?? all[0];
  shown?.scrollIntoView({ behavior: "smooth", block: "start" });
  return !!shown;
}
