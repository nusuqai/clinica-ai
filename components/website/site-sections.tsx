import type { SiteData, SiteSection } from "@/lib/website/types";
import { dataFor, fullConfig, isEmptySection, variantOf } from "./define";
import { getSiteComponent } from "./registry";
import { canEmbed } from "./blocks";
import { NestedSectionProvider, SiteDataProvider } from "./site-root";

/**
 * One section from its description. Unknown components, and sections built on a
 * list with nothing in it yet (no offers, no doctors…), are left out.
 */
export function SiteSectionView({ section, data }: { section: SiteSection; data: SiteData }) {
  const component = getSiteComponent(section.component);
  if (!component || section.hidden || isEmptySection(component, section, data)) return null;
  const { Component } = variantOf(component, section).design;
  const shown = dataFor(section, data);
  return (
    // Links such as "our WhatsApp" read the data from here, so they follow too.
    <SiteDataProvider value={shown}>
      <Component config={fullConfig(component, section)} data={shown} />
    </SiteDataProvider>
  );
}

/** A ready component inside a custom section. */
function Nested({ section, data }: { section: SiteSection; data: SiteData }) {
  const component = getSiteComponent(section.component);
  return component && canEmbed(component) ? (
    <SiteSectionView section={section} data={data} />
  ) : null;
}

export function SiteSections({ sections, data }: { sections: SiteSection[]; data: SiteData }) {
  return (
    <NestedSectionProvider value={Nested}>
      <SiteDataProvider value={data}>
        {sections.map((section, i) => (
          // "contents" adds no box, so sticky headers keep working. The index
          // lets the studio find a section in the preview.
          <div key={`${section.component}-${i}`} data-section={i} className="contents">
            <SiteSectionView section={section} data={data} />
          </div>
        ))}
      </SiteDataProvider>
    </NestedSectionProvider>
  );
}
