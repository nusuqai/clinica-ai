"use client";

import { useSearchParams } from "next/navigation";
import LinkTabs from "@/components/general/link-tabs";

/**
 * <LinkTabs> for a layout. A layout isn't re-rendered when only the search
 * params change, so it can't pass the active tab down; this reads `?tab=` on
 * the client instead. Put the tab bar in the route's layout.tsx and the active
 * panel in page.tsx: a tab switch then refetches only the page.
 */
export default function UrlTabs({
  basePath,
  tabs,
  defaultValue,
  skeletons,
  children,
}: {
  /** The route's path; each tab links to `${basePath}?tab=<value>`. */
  basePath: string;
  tabs: { value: string; label: string; icon?: React.ReactNode }[];
  /** The tab shown when `?tab=` is missing or names no tab. */
  defaultValue: string;
  skeletons?: Partial<Record<string, React.ReactNode>>;
  children: React.ReactNode;
}) {
  const raw = useSearchParams().get("tab");
  const value = tabs.some((t) => t.value === raw) ? raw! : defaultValue;
  return (
    <LinkTabs
      value={value}
      tabs={tabs.map((t) => ({ ...t, href: `${basePath}?tab=${t.value}` }))}
      skeletons={skeletons}
    >
      {children}
    </LinkTabs>
  );
}
