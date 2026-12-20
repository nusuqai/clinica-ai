import type { ConfigValues } from "@/lib/website/fields";
import type { SiteData, SiteSection } from "@/lib/website/types";
import { getSiteComponent } from "./registry";
import { SiteDataProvider } from "./site-root";

/**
 * A page from its description. Unknown components, and sections built on a list
 * the clinic has not filled in yet (no offers, no doctors…), are left out.
 */
export function SiteSections({ sections, data }: { sections: SiteSection[]; data: SiteData }) {
  return (
    <SiteDataProvider value={data}>
      {sections.map(({ component: id, config, hidden }, i) => {
        const component = getSiteComponent(id);
        if (!component || hidden) return null;
        if (component.needs && !data[component.needs].length) return null;
        const { Component, defaults } = component;
        return (
          // "contents" adds no box, so sticky headers keep working. The index
          // lets the studio find a section in the preview.
          <div key={`${id}-${i}`} data-section={i} className="contents">
            <Component config={{ ...defaults, ...config } as ConfigValues} data={data} />
          </div>
        );
      })}
    </SiteDataProvider>
  );
}
