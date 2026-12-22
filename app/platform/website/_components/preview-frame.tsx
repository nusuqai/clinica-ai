"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PREVIEW_PATH, type PreviewMessage, type PreviewTarget } from "@/lib/website/preview";
import type { CurrentRecord, SiteData, SiteSection } from "@/lib/website/types";
import { useStudio, type Device } from "./studio-provider";

const WIDTHS: Record<Device, number> = { desktop: 1440, tablet: 820, phone: 390 };
const PHONE_HEIGHT = 800;
const GUTTER = 20;

/**
 * Sections at a real screen width. The frame keeps that width and is
 * scaled down to fit, so what you see is what a visitor on that screen gets.
 */
export function PreviewFrame({
  sections,
  data,
  title,
  path,
  record,
  show,
  onLink,
  onSelect,
}: {
  sections: SiteSection[];
  data: SiteData;
  title: string;
  path?: string;
  record?: CurrentRecord | null;
  /** A new object scrolls the preview to its target. */
  show?: PreviewTarget | null;
  onLink?: (href: string) => void;
  onSelect?: (section: number) => void;
}) {
  const { theme, locale, setLocale, device, scheme, setScheme } = useStudio();
  const frame = useRef<HTMLIFrameElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin) return;
      if (e.source !== frame.current?.contentWindow) return;
      switch (e.data?.type) {
        case "site-preview:ready":
          return setReady(true);
        case "site-preview:link":
          return onLink?.(e.data.href);
        case "site-preview:select":
          return onSelect?.(e.data.section);
        case "site-preview:locale":
          return setLocale(locale === "ar" ? "en" : "ar");
        case "site-preview:scheme":
          return setScheme(scheme === "dark" ? "light" : "dark");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onLink, onSelect, locale, setLocale, scheme, setScheme]);

  const send = useCallback(() => {
    const message: PreviewMessage = {
      type: "site-preview:render",
      state: { sections, data, theme, locale, scheme, path, record },
    };
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  }, [sections, data, theme, locale, scheme, path, record]);

  // Either side may load first. Sending here covers a frame that is already up
  // (it answers "ready"); its own "ready" on load covers one that comes later.
  useEffect(() => send(), [ready, send]);

  // After the render above, so a page that just changed is already there.
  useEffect(() => {
    if (!show) return;
    const message: PreviewMessage = { type: "site-preview:show", target: show };
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  }, [show]);

  const width = WIDTHS[device];
  const scale = Math.min(1, (size.width - GUTTER * 2) / width);
  const room = (size.height - GUTTER * 2) / scale;
  const height = device === "phone" ? Math.min(PHONE_HEIGHT, room) : room;

  return (
    <div ref={area} className="relative h-[70vh] overflow-hidden bg-background lg:h-auto lg:flex-1">
      <div
        dir="ltr"
        className="absolute left-1/2 top-5 origin-top overflow-hidden rounded-lg bg-card shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_2px_6px_rgb(0_0_0/0.06)]"
        style={{
          width,
          height: Math.max(0, height),
          transform: `translateX(-50%) scale(${scale})`,
          visibility: size.width ? "visible" : "hidden",
        }}
      >
        <iframe
          ref={frame}
          src={PREVIEW_PATH}
          title={`معاينة: ${title}`}
          className="size-full border-0"
        />
      </div>
      {!ready && (
        <p
          role="status"
          className="absolute inset-0 flex items-center justify-center font-sans text-sm text-muted-foreground"
        >
          جارٍ تحميل المعاينة…
        </p>
      )}
    </div>
  );
}
