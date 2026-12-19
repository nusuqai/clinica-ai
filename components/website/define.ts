import type { ComponentType } from "react";
import type { ConfigValues, Field } from "@/lib/website/fields";
import type { SiteData } from "@/lib/website/types";

export interface SectionProps<C> {
  config: C;
  data: SiteData;
}

export type ComponentCategory = "header" | "footer";

export interface SiteComponent {
  id: string;
  category: ComponentCategory;
  name: string;
  /** What it looks like and when to choose it. */
  description: string;
  fields: Field[];
  defaults: ConfigValues;
  Component: ComponentType<SectionProps<ConfigValues>>;
}

/**
 * Registers a website component. Checks that every default has a field and
 * every field a default, so a config can never hold something nobody can edit.
 */
export function defineComponent<C extends object>(
  def: Pick<SiteComponent, "id" | "category" | "name" | "description"> & {
    defaults: C;
    fields: (Field & { key: keyof C & string })[];
    Component: ComponentType<SectionProps<C>>;
  }
): SiteComponent {
  const keys = new Set<string>(def.fields.map((f) => f.key));
  const mismatch = [
    ...Object.keys(def.defaults).filter((k) => !keys.has(k)),
    ...[...keys].filter((k) => !(k in def.defaults)),
  ];
  if (mismatch.length) throw new Error(`${def.id}: fields and defaults differ: ${mismatch}`);
  return def as unknown as SiteComponent;
}
