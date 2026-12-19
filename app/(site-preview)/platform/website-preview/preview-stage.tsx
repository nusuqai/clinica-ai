"use client";

import Image from "next/image";
import { useEffect, useState, type MouseEvent } from "react";
import { getSiteComponent } from "@/components/website/registry";
import { SiteRoot } from "@/components/website/site-root";
import type { PreviewMessage, PreviewState } from "@/lib/website/preview";
import { SAMPLE_SITE } from "@/lib/website/sample-data";

export function PreviewStage() {
  const [state, setState] = useState<PreviewState | null>(null);

  useEffect(() => {
    const sayReady = () => {
      const ready: PreviewMessage = { type: "site-preview:ready" };
      window.parent.postMessage(ready, window.location.origin);
    };
    let answered = false;
    const onMessage = (e: MessageEvent<PreviewMessage>) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.type !== "site-preview:render") return;
      setState(e.data.state);
      if (!answered) sayReady();
      answered = true;
    };
    window.addEventListener("message", onMessage);
    sayReady();
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const component = getSiteComponent(state?.componentId ?? null);
  if (!state || !component) return null;
  const { Component, category, id } = component;

  // Links look and focus like real ones but lead nowhere in a preview.
  const blockLinks = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) e.preventDefault();
  };

  return (
    <div onClickCapture={blockLinks} className="[&~.noise-overlay]:hidden">
      <SiteRoot theme={state.theme} locale={state.locale} className="flex min-h-screen flex-col">
        {category === "footer" && <PageStandIn part="end" />}
        <Component key={id} config={state.config} data={SAMPLE_SITE} />
        {category === "header" && <PageStandIn part="start" />}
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
