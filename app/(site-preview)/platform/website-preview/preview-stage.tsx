"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getSiteComponent } from "@/components/website/registry";
import { CurrentRecordProvider, SiteRoot } from "@/components/website/site-root";
import { goToAnchor } from "@/components/website/screen-copy";
import { SiteSections } from "@/components/website/site-sections";
import type { PreviewMessage, PreviewState, PreviewTarget } from "@/lib/website/preview";

const tell = (message: PreviewMessage) =>
  window.parent.postMessage(message, window.location.origin);

/** Scrolls to a section's anchor. False when the page has no such section. */
function goTo(anchor: string) {
  if (anchor) return goToAnchor(anchor);
  document.documentElement.scrollIntoView({ behavior: "smooth" });
  return true;
}

/** The first box of a section that this screen size shows (copies for others have none). */
const firstShown = (el: Element | null) =>
  el && [...el.querySelectorAll("*")].find((e) => e.getClientRects().length > 0);

export function PreviewStage() {
  const [state, setState] = useState<PreviewState | null>(null);

  const [target, setTarget] = useState<PreviewTarget | null>(null);

  useEffect(() => {
    const sayReady = () => tell({ type: "site-preview:ready" });
    let answered = false;
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type === "site-preview:show") return setTarget(e.data.target);
      if (e.data?.type !== "site-preview:render") return;
      setState(e.data.state);
      if (!answered) sayReady();
      answered = true;
    };
    window.addEventListener("message", onMessage);
    sayReady();
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const pressed = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!target) return;
    if (target.section !== undefined)
      firstShown(document.querySelector(`[data-section="${target.section}"]`))?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    else if (target.anchor) goTo(target.anchor);
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [target]);

  if (!state) return null;
  const { sections, data, theme, locale, scheme, path, record = null } = state;
  // A header, footer or floating buttons alone get a page to scroll against.
  const alone =
    sections.length === 1 && getSiteComponent(sections[0].component)?.group === "frame"
      ? sections[0].component
      : undefined;

  // Links look and focus like real ones. Those that stay on the page scroll;
  // the studio decides what to do with the rest.
  const onClick = (e: MouseEvent) => {
    // The end of a swipe is not a click. Clicks from the keyboard or from code
    // have no detail and no position.
    const from = pressed.current;
    if (from && e.detail && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    const el = e.target as HTMLElement;
    if (el.closest("[data-scheme-switch]")) return tell({ type: "site-preview:scheme" });
    const link = el.closest("a");
    const href = link?.getAttribute("href");
    if (href) {
      e.preventDefault();
      if (link!.hasAttribute("data-locale-switch")) return tell({ type: "site-preview:locale" });
      if (href.startsWith("#") && goTo(href.slice(1))) return;
      return tell({ type: "site-preview:link", href });
    }
    const section = el.closest("[data-section]")?.getAttribute("data-section");
    if (section) tell({ type: "site-preview:select", section: Number(section) });
  };

  return (
    <div
      onPointerDownCapture={(e) => {
        pressed.current = { x: e.clientX, y: e.clientY };
      }}
      onClickCapture={onClick}
      className="[&~.noise-overlay]:hidden"
    >
      <SiteRoot
        theme={theme}
        locale={locale}
        scheme={scheme}
        path={path}
        className="flex min-h-screen flex-col"
      >
        {alone === "footer" && <PageStandIn part="end" />}
        <CurrentRecordProvider value={record}>
          <SiteSections sections={sections} data={data} />
        </CurrentRecordProvider>
        {alone && alone !== "footer" && <PageStandIn part="start" />}
      </SiteRoot>
    </div>
  );
}

/** Quiet stand-in for the rest of the page, to see a header scroll or a footer arrive. */
function PageStandIn({ part }: { part: "start" | "end" }) {
  const rows = (
    <div className="mx-auto max-w-[1240px] space-y-5 px-5 py-16 md:px-8">
      <div className="h-8 w-1/3 rounded-lg bg-secondary" />
      <div className="grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 rounded-2xl bg-secondary" />
        ))}
      </div>
    </div>
  );
  if (part === "end")
    return (
      <div aria-hidden className="flex-1">
        {rows}
      </div>
    );
  return (
    <div aria-hidden>
      <div className="relative h-[560px]">
        <Image
          src="/landing/hero-suite.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      </div>
      {rows}
      {rows}
    </div>
  );
}
