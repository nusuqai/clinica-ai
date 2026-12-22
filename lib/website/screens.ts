/**
 * A section can look different on each screen size: hidden on some, or drawn
 * with another variant on the tablet or the phone. The content stays one and
 * the same everywhere (texts, pictures, the clinic's lists); only the design
 * changes, so every screen size shows search engines the same page.
 *
 * A smaller screen follows the larger one until it is given its own design:
 * the phone follows the tablet, the tablet follows the computer. Every copy is
 * in the page, and CSS shows the one for the screen (the widths below are the
 * image settings' too), so nothing depends on guessing the visitor's device.
 */
import type { ConfigValues, Field } from "./fields";
import { same } from "./same";
import type { SiteSection } from "./types";

export const SCREENS = ["desktop", "tablet", "phone"] as const;
export type Screen = (typeof SCREENS)[number];
export type SmallScreen = Exclude<Screen, "desktop">;

export const SCREEN_NAMES: Record<Screen, string> = {
  desktop: "الكمبيوتر",
  tablet: "التابلت",
  phone: "الهاتف",
};

/** A smaller screen's own design: its variant, and the options it changes. */
export interface ScreenDesign {
  variant: string;
  config?: Record<string, unknown>;
}

/** What the switching needs to know about a variant. */
export interface VariantShape {
  id: string;
  /** The options the variant sets itself. */
  config: ConfigValues;
  fields: Field[];
}

/** Two options that hold the same kind of value, so it can move between them. */
export function interchangeable(a: Field | undefined, b: Field | undefined) {
  if (!a || !b || a.shape || b.shape) return false;
  const kind = ({ label, description, group, advanced, when, ...rest }: Field) => rest;
  return same(kind(a), kind(b));
}

/**
 * The section moved to another variant. What someone wrote stays wherever the
 * new design has a place for it; looks stay unless the new variant sets them.
 */
export function moveTo(section: SiteSection, from: VariantShape, to: VariantShape): SiteSection {
  const field = (v: VariantShape, key: string) => v.fields.find((f) => f.key === key);
  const kept = Object.entries(section.config ?? {}).filter(
    ([key]) =>
      interchangeable(field(from, key), field(to, key)) &&
      (field(to, key)!.group === "content" || !(key in to.config))
  );
  return { ...section, variant: to.id, config: Object.fromEntries(kept) };
}

/** The design a screen size has, its own or the one it follows; none = the computer's. */
export function designFor(section: SiteSection, screen: Screen): ScreenDesign | undefined {
  if (screen === "desktop") return undefined;
  if (screen === "tablet") return section.screens?.tablet;
  return section.screens?.phone ?? section.screens?.tablet;
}

/** Where a screen size's design comes from: itself, or the size it follows. */
export function designSource(section: SiteSection, screen: Screen): Screen {
  if (screen === "phone" && section.screens?.phone) return "phone";
  if (screen !== "desktop" && section.screens?.tablet) return "tablet";
  return "desktop";
}

/** The section as one screen size draws it: that size's design, the shared content. */
export function sectionOn(
  section: SiteSection,
  screen: Screen,
  find: (variant: string | undefined) => VariantShape | null
): SiteSection {
  const { screens, hideOn, ...base } = section;
  const own = designFor(section, screen);
  if (!own) return base;
  const from = find(base.variant);
  const to = find(own.variant);
  if (!from || !to) return base;
  const moved = from.id === to.id ? base : moveTo(base, from, to);
  return { ...moved, variant: to.id, config: { ...moved.config, ...own.config } };
}

export const isShownOn = (section: SiteSection, screen: Screen) =>
  !section.hideOn?.includes(screen);

/** Does anything differ between screen sizes? */
export const variesByScreen = (section: SiteSection) =>
  !!(section.hideOn?.length || section.screens?.tablet || section.screens?.phone);

/**
 * One entry for each different look, with the screen sizes that show it.
 * Sizes the section is hidden on are in none. One entry for all three = the
 * section is the same everywhere.
 */
export function screenGroups(
  section: SiteSection,
  find: (variant: string | undefined) => VariantShape | null
): { on: Screen[]; section: SiteSection }[] {
  const groups: { on: Screen[]; section: SiteSection }[] = [];
  for (const screen of SCREENS) {
    if (!isShownOn(section, screen)) continue;
    const drawn = sectionOn(section, screen, find);
    const group = groups.find((g) => same(g.section, drawn));
    if (group) group.on.push(screen);
    else groups.push({ on: [screen], section: drawn });
  }
  return groups;
}
