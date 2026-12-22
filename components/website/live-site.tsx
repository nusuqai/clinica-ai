"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import type { ResolvedSection } from "@/lib/website/design";
import type { ConfigValues } from "@/lib/website/fields";
import type { CurrentRecord, SiteData, SiteSection, SiteTheme } from "@/lib/website/types";
import { DESIGNS } from "./designs.generated";
import { SCREENS } from "@/lib/website/screens";
import { goToAnchor, ScreenCopy } from "./screen-copy";
import { SchemeCopy, useSite } from "./site-root";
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
  const shown = section.own ? { ...data, ...section.own } : data;
  // Screen sizes that look different each have a copy; CSS shows the right one.
  const looks = section.copies ?? [{ on: SCREENS, ...section }];
  // So do light and dark mode, when the section has pictures or colours of its own for dark.
  const twice = useSite().scheme === "auto" && looks.some((l) => l.dark);
  return (
    <SiteDataProvider value={shown}>
      {looks.map((look) => {
        const Component = DESIGNS[look.design];
        if (!Component) return null;
        const draw = (dark?: ConfigValues) => (
          <ScreenCopy on={[...look.on]}>
            <Component config={dark ? { ...look.config, ...dark } : look.config} data={shown} />
          </ScreenCopy>
        );
        return twice ? (
          <Fragment key={look.on.join()}>
            <SchemeCopy scheme="light">{draw()}</SchemeCopy>
            <SchemeCopy scheme="dark">{draw(look.dark ?? undefined)}</SchemeCopy>
          </Fragment>
        ) : (
          <Fragment key={look.on.join()}>{draw()}</Fragment>
        );
      })}
    </SiteDataProvider>
  );
}

/** A ready component inside a custom section: the server already filled it in. */
function Nested({ section, data }: { section: SiteSection; data: SiteData }) {
  return <LiveSection section={section as unknown as ResolvedSection} data={data} />;
}

const BookingWindow = dynamic(() => import("./flows/booking-window").then((m) => m.BookingWindow));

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
  /** The booking steps, when buttons open them in a window. null = they open /book. */
  booking: ResolvedSection | null;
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
  booking,
  topHeading,
  preview,
  children,
}: LiveSiteProps) {
  const router = useRouter();
  /** What the pressed button chose ("doctor=…"); null = the window is closed. */
  const [choosing, setChoosing] = useState<string | null>(null);

  // Arriving at "/#contact": the browser goes to the first "contact", which may
  // be the copy for another screen size. Go to the one shown instead.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id && sections.some((s) => s.copies)) goToAnchor(id);
  }, [path, sections]);

  // Links are ordinary links, so they work before any script has loaded and
  // search engines follow them. Once it has, pages open without a full reload.
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = (e.target as HTMLElement).closest("a");
    const href = link?.getAttribute("href");
    // A section can be in the page twice (one per screen size): go to the one shown.
    if (href?.startsWith("#") && href.length > 1 && goToAnchor(href.slice(1))) {
      e.preventDefault();
      history.pushState(null, "", href);
      return;
    }
    if (!link || link.target || !href?.startsWith("/") || href.startsWith("/preview/")) return;
    e.preventDefault();
    const [to, chosen = ""] = href.split("?");
    if (booking && to === "/book" && path !== "/book") return setChoosing(chosen);
    setChoosing(null);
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
              {booking && choosing !== null && (
                <BookingWindow start={choosing} onClose={() => setChoosing(null)}>
                  <LiveSection section={booking} data={data} />
                </BookingWindow>
              )}
            </SiteDataProvider>
          </CurrentRecordProvider>
        </NestedSectionProvider>
      </SiteRoot>
    </div>
  );
}
