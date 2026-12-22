import type { ComponentType } from "react";
import type { ConfigValues, Field } from "@/lib/website/fields";
import { same } from "@/lib/website/same";
import {
  interchangeable,
  moveTo,
  screenGroups,
  sectionOn,
  type Screen,
  type SmallScreen,
  type VariantShape,
} from "@/lib/website/screens";
import type { DataKey, RecordKind, SiteData, SiteSection } from "@/lib/website/types";

export interface SectionProps<C> {
  config: C;
  data: SiteData;
}

/** The clinic lists (doctors, offers…) a section can be built on. */
export type SiteList = {
  [K in keyof SiteData]: SiteData[K] extends unknown[] ? K : never;
}[keyof SiteData];

/** One way to build a section: its code and the options that code understands. */
export interface Design {
  id: string;
  name: string;
  /** What it looks like and when to choose it. */
  description: string;
  /** The section is left out of a page while there are none of these. */
  needs?: SiteList;
  /** The clinic data it shows. A section can bring its own instead. */
  uses?: DataKey[];
  fields: Field[];
  defaults: ConfigValues;
  Component: ComponentType<SectionProps<ConfigValues>>;
}

/** A named starting point: a design, and the options that shape it. */
export interface Variant {
  id: string;
  name: string;
  design: Design;
  config: ConfigValues;
  /** Still drawn where a site uses it, but no longer offered. */
  retired?: boolean;
}

export type ComponentGroup = "frame" | "intro" | "care" | "trust" | "flows" | "custom";

/** What a person picks: one kind of content, in all the shapes it comes in. */
export interface SiteComponent {
  id: string;
  group: ComponentGroup;
  name: string;
  description: string;
  /** Belongs to the page of one service or one doctor, and nowhere else. */
  only?: RecordKind;
  /** The first is the component as it opens. */
  variants: Variant[];
  /** Still drawn where a site uses it, but no longer offered. */
  retired?: boolean;
}

interface DesignVariant<C> {
  id: string;
  name: string;
  config: Partial<C>;
  retired?: boolean;
}
export type DesignWithVariants = Design & { variants: DesignVariant<ConfigValues>[] };

/**
 * Describes one design. Checks that every default has a field and every field a
 * default, so a config can never hold something nobody can edit, and that every
 * value of a "shape" field has a variant, because that is the only way to it.
 */
export function defineDesign<C extends object>(
  def: Pick<Design, "id" | "name" | "description" | "needs" | "uses"> & {
    defaults: C;
    /** None = the design is one variant, under its own name. */
    variants?: DesignVariant<C>[];
    fields: (Field & { key: keyof C & string })[];
    Component: ComponentType<SectionProps<C>>;
  }
): DesignWithVariants {
  const keys = new Set<string>(def.fields.map((f) => f.key));
  const mismatch = [
    ...Object.keys(def.defaults).filter((k) => !keys.has(k)),
    ...[...keys].filter((k) => !(k in def.defaults)),
  ];
  if (mismatch.length) throw new Error(`${def.id}: fields and defaults differ: ${mismatch}`);
  const variants: DesignVariant<C>[] = def.variants ?? [
    { id: def.id.slice(def.id.indexOf("-") + 1), name: def.name, config: {} },
  ];
  for (const field of def.fields)
    if (field.shape && field.type === "select")
      for (const { value } of field.options)
        if (!variants.some((v) => (v.config[field.key] ?? def.defaults[field.key]) === value))
          throw new Error(`${def.id}: no variant shows ${field.key} "${value}"`);
  return { ...def, variants } as unknown as DesignWithVariants;
}

/** Gathers designs for the same content into one component. */
export function defineComponent({
  designs,
  ...def
}: Omit<SiteComponent, "variants"> & { designs: DesignWithVariants[] }): SiteComponent {
  const variants = designs.flatMap(({ variants, ...design }) =>
    variants.map((v) => ({ ...v, design }) as Variant)
  );
  const ids = variants.map((v) => v.id);
  const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (twice.length) throw new Error(`${def.id}: variants share an id: ${twice}`);
  return { ...def, variants };
}

// ─── A section and its variant ─────────────────────────────────────────────────

export const variantOf = (component: SiteComponent, section: Pick<SiteSection, "variant">) =>
  component.variants.find((v) => v.id === section.variant) ?? component.variants[0];

/** The options as the variant sets them, before anyone changes one. */
export const baseConfig = (variant: Variant): ConfigValues => ({
  ...variant.design.defaults,
  ...variant.config,
});

export const fullConfig = (component: SiteComponent, section: SiteSection): ConfigValues => ({
  ...baseConfig(variantOf(component, section)),
  ...(section.config as ConfigValues),
});

/** Keeps only the options that differ from the variant's own. */
export function withConfig(
  component: SiteComponent,
  section: SiteSection,
  config: ConfigValues
): SiteSection {
  const base = baseConfig(variantOf(component, section));
  const changes = Object.entries(config).filter(([key, v]) => !same(v, base[key]));
  return { ...section, config: Object.fromEntries(changes) };
}

const shapeOf = (v: Variant): VariantShape => ({
  id: v.id,
  config: v.config,
  fields: v.design.fields,
});
const finder = (component: SiteComponent) => (variant: string | undefined) =>
  shapeOf(variantOf(component, { variant }));

/**
 * Switches to another variant. What someone wrote stays wherever the new design
 * has a place for it; looks stay unless the new variant sets them itself.
 */
export const withVariant = (component: SiteComponent, section: SiteSection, id: string) =>
  moveTo(
    section,
    shapeOf(variantOf(component, section)),
    shapeOf(variantOf(component, { variant: id }))
  );

/** The section as one screen size draws it. */
export const onScreen = (component: SiteComponent, section: SiteSection, screen: Screen) =>
  sectionOn(section, screen, finder(component));

/** Each different look of the section, with the screen sizes that show it. */
export const screenCopies = (component: SiteComponent, section: SiteSection) =>
  screenGroups(section, finder(component));

/**
 * Keeps what was changed while looking at a smaller screen. Texts, pictures and
 * the section's own lists are the same everywhere, so they go to the section;
 * the variant and the other options go to that screen size alone.
 */
export function withScreenEdit(
  component: SiteComponent,
  section: SiteSection,
  screen: SmallScreen,
  edited: SiteSection
): SiteSection {
  const base = variantOf(component, section);
  const to = variantOf(component, edited);
  const hadOwn = !!section.screens?.[screen];
  // The screen with this variant and nothing changed yet: what each value is measured against.
  const fresh = onScreen(
    component,
    { ...section, screens: { ...section.screens, [screen]: { variant: to.id } } },
    screen
  );
  const before = fullConfig(component, fresh);
  const after = fullConfig(component, edited);
  const shared: ConfigValues = {};
  const own: ConfigValues = {};
  for (const key of Object.keys(after)) {
    if (same(after[key], before[key])) continue;
    const field = to.design.fields.find((f) => f.key === key);
    const there = base.design.fields.find((f) => f.key === key);
    if (field?.group === "content" && interchangeable(field, there)) shared[key] = after[key];
    else own[key] = after[key];
  }
  const updated = Object.keys(shared).length
    ? withConfig(component, section, { ...fullConfig(component, section), ...shared })
    : section;
  const inherited = onScreen(component, section, screen);
  // Only content changed, on a screen without a design of its own: it keeps following.
  const keepFollowing = !hadOwn && !Object.keys(own).length && to.id === inherited.variant;
  const screens = { ...section.screens };
  if (!keepFollowing) screens[screen] = { variant: to.id, config: own };
  return {
    ...updated,
    own: edited.own,
    screens: Object.keys(screens).length ? screens : undefined,
  };
}

/** What a section shows: the clinic's data, with the section's own over it. */
export const dataFor = (section: SiteSection, data: SiteData): SiteData =>
  section.own ? { ...data, ...section.own } : data;

/** A section built on a list that has nothing in it yet. */
export function isEmptySection(component: SiteComponent, section: SiteSection, data: SiteData) {
  const { needs } = variantOf(component, section).design;
  return !!needs && !dataFor(section, data)[needs].length;
}
