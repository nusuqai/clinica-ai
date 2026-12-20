"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { CATEGORIES, SITE_COMPONENTS, getSiteComponent } from "@/components/website/registry";
import { cn } from "@/lib/utils";
import { SAMPLE_SITE } from "@/lib/website/sample-data";
import { SAMPLE_SITES } from "@/lib/website/sites";
import { ConfigPanel } from "./config-panel";
import { announceLink } from "./link-notice";
import { PreviewFrame } from "./preview-frame";
import { PreviewToolbar } from "./preview-toolbar";
import { useStudio } from "./studio-provider";

/** Pick a component, see it live, change its options. */
export function ComponentsWorkspace() {
  const router = useRouter();
  // The open component is in the address, so a link can point at it.
  const component = getSiteComponent(useSearchParams().get("c")) ?? SITE_COMPONENTS[0];
  const { configOf, setConfig } = useStudio();
  const sections = useMemo(
    () => [{ component: component.id, config: configOf(component.id) }],
    [component.id, configOf]
  );

  return (
    <div className="flex flex-col lg:grid lg:h-full lg:grid-cols-[200px_minmax(0,1fr)_320px]">
      <nav
        aria-label="قائمة المكونات"
        className="border-b border-border bg-card p-3 lg:overflow-y-auto lg:border-b-0 lg:border-e"
      >
        {CATEGORIES.map((category) => (
          <section key={category.id} className="mb-5">
            <h2 className="px-3 pb-1.5 font-sans text-xs text-muted-foreground">
              {category.label}
            </h2>
            <ul className="flex flex-wrap gap-0.5 lg:flex-col">
              {SITE_COMPONENTS.filter((c) => c.category === category.id).map((c) => {
                const active = c.id === component.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-current={active || undefined}
                      onClick={() =>
                        router.replace(`/platform/website?c=${c.id}`, { scroll: false })
                      }
                      className={cn(
                        "min-h-10 w-full rounded-lg px-3 text-start font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                        active
                          ? "bg-primary font-medium text-primary-foreground"
                          : "text-foreground hover:bg-muted"
                      )}
                    >
                      {c.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>

      <section aria-label="المعاينة" className="flex min-w-0 flex-col lg:min-h-0">
        <PreviewToolbar />
        <PreviewFrame
          sections={sections}
          data={SAMPLE_SITE}
          title={component.name}
          onLink={(href) => announceLink(href, SAMPLE_SITES[0].pages)}
        />
      </section>

      <ConfigPanel
        key={component.id}
        component={component}
        config={configOf(component.id)}
        onChange={(config) => setConfig(component.id, config)}
      />
    </div>
  );
}
