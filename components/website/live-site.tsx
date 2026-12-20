"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import type { ResolvedSection } from "@/lib/website/design";
import type { CurrentRecord, SiteData, SiteSection, SiteTheme } from "@/lib/website/types";
import { DESIGNS } from "./designs.generated";
import { EagerProvider, TopHeadingProvider } from "./sections/shared";
import {
  CurrentRecordProvider,
  NestedSectionProvider,
  SiteDataProvider,
  SiteRoot,
  type LiveInfo,
} from "./site-root";

/** A published page in a visitor's browser. Downloads only the designs it shows. */

function LiveSection({ section, data }: { section: ResolvedSection; data: SiteData }) {
  const Component = DESIGNS[section.design];
  if (!Component) return null;
  const shown = section.own ? { ...data, ...section.own } : data;
  return (
    <SiteDataProvider value={shown}>
      <Component config={section.config} data={shown} />
    </SiteDataProvider>
  );
}

/** A ready component inside a custom section: the server already filled it in. */
function Nested({ section, data }: { section: SiteSection; data: SiteData }) {
  return <LiveSection section={section as unknown as ResolvedSection} data={data} />;
}

export interface LiveSiteProps {
  theme: SiteTheme;
  path: string;
  /** Name of the page, for when no section says it. */
  title: string;
  info: LiveInfo;
  data: SiteData;
  record: CurrentRecord | null;
  /** Absent on the sign-in screens. */
  frame: Record<"header" | "footer" | "floating" | "chat", ResolvedSection | null> | null;
  sections: ResolvedSection[];
  /** Which section's heading is the page's, "own" when one brings it, null for none. */
  topHeading: number | "own" | null;
  /** The draft, through a preview link. */
  preview: boolean;
  children?: ReactNode;
}

export function LiveSite({
  theme,
  path,
  title,
  info,
  data,
  record,
  frame,
  sections,
  topHeading,
  preview,
  children,
}: LiveSiteProps) {
  const router = useRouter();

  // Links are ordinary links, so they work before any script has loaded and
  // search engines follow them. Once it has, pages open without a full reload.
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as HTMLElement).closest("a");
    const href = link?.getAttribute("href");
    if (!link || link.target || !href?.startsWith("/") || href.startsWith("/preview/")) return;
    e.preventDefault();
    router.push(href);
  };

  const part = (section: ResolvedSection | null | undefined) =>
    section && <LiveSection section={section} data={data} />;

  return (
    <div onClick={onClick} className="flex flex-1 flex-col [&~.noise-overlay]:hidden">
      <SiteRoot
        theme={theme}
        locale="ar"
        path={path}
        live={info}
        className="flex min-h-screen flex-1 flex-col"
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:bg-surface focus:px-5 focus:py-3 focus:font-bold focus:text-heading"
        >
          تخطَّ إلى المحتوى
        </a>
        {preview && (
          <div
            role="status"
            data-tone="accent"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-5 py-2 text-center text-[length:var(--step-sm)]"
          >
            <span>هذه معاينة للمسودة. الزوار لا يرونها قبل النشر.</span>
            {/* Leaving clears a cookie on the server, which takes a full page load. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/preview/exit"
              className="inline-flex min-h-9 items-center font-bold underline underline-offset-4"
            >
              إنهاء المعاينة
            </a>
          </div>
        )}
        <NestedSectionProvider value={Nested}>
          <CurrentRecordProvider value={record}>
            <SiteDataProvider value={data}>
              {part(frame?.header)}
              <main id="main" className="flex flex-1 flex-col">
                {topHeading === null && <h1 className="sr-only">{title}</h1>}
                {sections.map((section, i) => (
                  <EagerProvider key={section.index} value={i === 0}>
                    <TopHeadingProvider value={i === topHeading}>
                      {part(section)}
                    </TopHeadingProvider>
                  </EagerProvider>
                ))}
                {children}
              </main>
              {part(frame?.footer)}
              {part(frame?.floating)}
              {part(frame?.chat)}
            </SiteDataProvider>
          </CurrentRecordProvider>
        </NestedSectionProvider>
      </SiteRoot>
    </div>
  );
}
