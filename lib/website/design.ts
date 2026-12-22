import "server-only";
import { z } from "zod";
import type { Block, ConfigValues, Field } from "./fields";
import { isHex } from "./colors";
import { darkValues, isDarkField } from "./dark";
import { CHANNELS } from "./channels";
import manifestJson from "./manifest.json";
import { VIEW_LIMITS, VIEW_SHAPES } from "./image-view";
import { ensureRequiredPages, SCHEMA_VERSION } from "./sites";
import {
  SCREEN_NAMES,
  SCREENS,
  screenGroups,
  sectionOn,
  type Screen,
  type VariantShape,
} from "./screens";
import { FONT_PAIRS } from "./typography";
import type { DataKey, SiteData, SiteDesign, SiteSection } from "./types";

/**
 * The saved JSON of a website: checking it, bringing an old one up to date, and
 * turning it into what a page draws. Components are known here only through the
 * manifest (scripts/website-manifest.mjs), because their code runs in browsers.
 */

interface ManifestDesign {
  id: string;
  name: string;
  needs?: keyof SiteData;
  uses?: DataKey[];
  fields: Field[];
  defaults: ConfigValues;
  /** The #anchor it answers to on a page. */
  anchor: string | null;
  /** Has a section heading that can be the title of the page. */
  heads: boolean;
}
interface ManifestComponent {
  id: string;
  group: string;
  name: string;
  variants: { id: string; name: string; design: string; config: ConfigValues; retired?: boolean }[];
}
export const MANIFEST = manifestJson as unknown as {
  components: ManifestComponent[];
  designs: Record<string, ManifestDesign>;
};
const COMPONENTS = new Map(MANIFEST.components.map((c) => [c.id, c]));

/** The component, variant and design behind a section, or null when unknown. */
function lookUp(section: Pick<SiteSection, "component" | "variant">) {
  const component = COMPONENTS.get(section.component);
  if (!component) return null;
  const variant = section.variant
    ? component.variants.find((v) => v.id === section.variant)
    : component.variants[0];
  return variant ? { component, variant, design: MANIFEST.designs[variant.design] } : null;
}

// ─── Checking ──────────────────────────────────────────────────────────────────

const MAX_BYTES = 900_000;
const TEXT_MAX = 8000;

const text = z.object({ ar: z.string().max(TEXT_MAX), en: z.string().max(TEXT_MAX) });
/** Addresses that run code, or that exist only in the browser that made them. */
const UNSAFE = /^\s*(javascript|vbscript|data|blob|file):/i;
const url = z
  .string()
  .max(2000)
  .refine((v) => !UNSAFE.test(v), "عنوان غير صالح، أو ملف لم يكتمل رفعه");
const hex = z.string().refine(isHex, "لون غير صالح");
const gradient = z.object({
  type: z.enum(["linear", "radial"]),
  angle: z.number().min(-360).max(360),
  stops: z.array(hex).min(2).max(3),
});
const TONES = [
  "page",
  "surface",
  "muted",
  "primary",
  "accent",
  "gradient-brand",
  "gradient-deep",
  "gradient-soft",
] as const;
const background = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tone"), tone: z.enum(TONES) }),
  z.object({ type: z.literal("color"), color: hex, text: hex.nullable() }),
  z.object({ type: z.literal("gradient"), gradient, text: hex.nullable() }),
]);
const id = z.string().max(200);
const link = z.object({ label: text, href: url });
const viewSet = z
  .object({
    shape: z.enum(VIEW_SHAPES).optional(),
    height: z.number().min(VIEW_LIMITS.height.min).max(VIEW_LIMITS.height.max).optional(),
    width: z.number().min(VIEW_LIMITS.width.min).max(VIEW_LIMITS.width.max).optional(),
    align: z.enum(["start", "center", "end"]).optional(),
    fit: z.enum(["cover", "contain"]).optional(),
    x: z.number().min(0).max(100).optional(),
    y: z.number().min(0).max(100).optional(),
    zoom: z.number().min(VIEW_LIMITS.zoom.min).max(VIEW_LIMITS.zoom.max).optional(),
  })
  .strict();
const imageView = z
  .object({ desktop: viewSet.optional(), tablet: viewSet.optional(), phone: viewSet.optional() })
  .strict();

/** What a value of each kind of option must look like. */
function valueSchema(field: Field): z.ZodType {
  switch (field.type) {
    case "text":
      return text;
    case "boolean":
      return z.boolean();
    case "select":
      return z.string().refine((v) => field.options.some((o) => o.value === v), "اختيار غير موجود");
    case "number":
      return z.number().min(field.min).max(field.max);
    case "color":
      return hex.nullable();
    case "background":
      return background;
    case "links":
      return z.array(link).max(Math.max(field.max, 40));
    case "image":
    case "video":
      return url.nullable();
    case "imageView":
      return imageView;
    case "link":
      return url;
    case "actions":
      return z
        .array(link.extend({ look: z.enum(["solid", "gradient", "outline", "soft"]) }))
        .max(field.max);
    case "items":
      return z
        .array(z.record(z.string(), z.union([text, url, z.null()])))
        .max(Math.max(field.max, 60));
    case "parts":
      return z
        .array(z.string())
        .refine((v) => v.every((x) => field.options.some((o) => o.value === x)), "جزء غير موجود");
    case "records":
      return z.array(id).max(500);
    case "record":
      return id.nullable();
    case "quiz":
      return z
        .array(
          z.object({
            text,
            options: z.array(z.object({ label: text, serviceIds: z.array(id) })).max(20),
          })
        )
        .max(field.max);
    case "points":
      return z
        .array(
          z.object({
            label: text,
            x: z.number().min(0).max(100),
            y: z.number().min(0).max(100),
            teeth: z.array(z.number()).max(64),
            serviceIds: z.array(id),
          })
        )
        .max(100);
    case "channels":
      return z
        .array(
          z.object({
            type: z.string().refine((v) => v in CHANNELS, "نوع زر غير موجود"),
            label: text,
            value: url,
            message: text,
            href: url,
          })
        )
        .max(field.max);
    case "blocks":
      return z
        .array(
          z.object({
            type: z.string().max(40),
            place: z.enum(["full", "start", "middle", "end"]),
            config: z.record(z.string(), z.unknown()),
          })
        )
        .max(60);
  }
}

const screenShape = z.object({
  variant: z.string().max(80),
  config: z.record(z.string(), z.unknown()).optional(),
});
const sectionShape = z.object({
  component: z.string(),
  variant: z.string().optional(),
  config: z.record(z.string(), z.unknown()).optional(),
  own: z.record(z.string(), z.unknown()).optional(),
  hidden: z.boolean().optional(),
  dark: z.record(z.string(), z.unknown()).optional(),
  hideOn: z.array(z.enum(SCREENS)).max(3).optional(),
  screens: z
    .object({ tablet: screenShape.optional(), phone: screenShape.optional() })
    .strict()
    .optional(),
});
const seoShape = z.object({
  title: text.optional(),
  description: text.optional(),
  imageUrl: url.nullable().optional(),
  noindex: z.boolean().optional(),
});
const palette = z.object({
  id,
  name: text,
  description: z.string().max(500),
  ...{ primary: hex, secondary: hex, accent: hex, background: hex, surface: hex, foreground: hex },
  gradients: z.object({ brand: gradient, deep: gradient, soft: gradient }),
  dark: z.object({
    ...{
      primary: hex,
      secondary: hex,
      accent: hex,
      background: hex,
      surface: hex,
      foreground: hex,
    },
    gradients: z.object({ brand: gradient, deep: gradient, soft: gradient }),
  }),
});
const designShape = z.object({
  schemaVersion: z.number().int().min(1),
  theme: z.object({
    palette,
    type: z.object({
      pairId: z.string().refine((v) => FONT_PAIRS.some((p) => p.id === v), "خط غير موجود"),
      baseSize: z.number().min(12).max(24),
      scale: z.number().min(1).max(2),
      headingWeight: z.number().min(100).max(900).nullable(),
    }),
    motion: z.enum(["none", "subtle", "rich"]),
    darkMode: z.object({ enabled: z.boolean() }),
    brand: z.object({
      logo: url.nullable(),
      logoDark: url.nullable(),
      icon: url.nullable(),
      shareImage: url.nullable(),
    }),
  }),
  booking: z.enum(["page", "popup"]),
  header: sectionShape,
  footer: sectionShape,
  floating: sectionShape,
  chat: sectionShape,
  pages: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        path: z.string().regex(/^\/[a-z0-9-]*(\/\*)?$/, "عنوان صفحة غير صالح"),
        title: text,
        required: z.boolean().optional(),
        bare: z.boolean().optional(),
        record: z.enum(["service", "doctor"]).optional(),
        seo: seoShape.optional(),
        sections: z.array(sectionShape).max(60),
      })
    )
    .min(1)
    .max(80),
});

export class DesignError extends Error {}

const firstIssue = (error: z.ZodError) => {
  const { path, message } = error.issues[0];
  return `${message} (${path.join(".")})`;
};

/** Looks through everything, typed or not, for an address that must not be saved. */
function findUnsafe(value: unknown): string | null {
  if (typeof value === "string") return UNSAFE.test(value) ? value.slice(0, 60) : null;
  if (value && typeof value === "object")
    for (const inner of Object.values(value)) {
      const found = findUnsafe(inner);
      if (found) return found;
    }
  return null;
}

function checkSection(section: SiteSection, where: string): SiteSection {
  const found = lookUp(section);
  if (!found)
    throw new DesignError(
      `${where}: لا يوجد مكوّن «${section.component}${section.variant ? `/${section.variant}` : ""}».`
    );
  const config = checkConfig(found, section.config, where);
  // Another screen size's design is checked against its own variant's options.
  const screens: SiteSection["screens"] = {};
  const darkFields = found.design.fields.filter(isDarkField);
  for (const screen of ["tablet", "phone"] as const) {
    const own = section.screens?.[screen];
    if (!own) continue;
    const there = lookUp({ component: section.component, variant: own.variant });
    if (!there || there.variant.id !== own.variant)
      throw new DesignError(`${where}: لا يوجد شكل «${own.variant}» لـ${SCREEN_NAMES[screen]}.`);
    screens[screen] = { variant: own.variant, config: checkConfig(there, own.config, where) };
    for (const f of there.design.fields.filter(isDarkField))
      if (!darkFields.some((d) => d.key === f.key)) darkFields.push(f);
  }
  const hideOn = section.hideOn?.length ? [...new Set(section.hideOn)] : undefined;
  // Dark mode keeps only backgrounds, colours and pictures, checked like the rest.
  const dark = checkConfig(
    { ...found, design: { ...found.design, fields: darkFields } },
    section.dark,
    `${where} (الوضع الداكن)`
  );
  return {
    ...section,
    config,
    hideOn,
    dark: Object.keys(dark).length ? dark : undefined,
    screens: Object.keys(screens).length ? screens : undefined,
  };
}

function checkConfig(
  { design, component }: NonNullable<ReturnType<typeof lookUp>>,
  input: Record<string, unknown> | undefined,
  where: string
): Record<string, unknown> {
  const section = { config: input };
  const config: Record<string, unknown> = {};
  // An option that no longer exists is dropped; a wrong value stops the save.
  for (const field of design.fields) {
    const value = section.config?.[field.key];
    if (value === undefined) continue;
    const result = valueSchema(field).safeParse(value);
    if (!result.success)
      throw new DesignError(
        `${where}، ${component.name}، «${field.label}»: ${firstIssue(result.error)}`
      );
    config[field.key] =
      field.type === "blocks"
        ? (value as Block[]).map((b) =>
            b.type === "component"
              ? {
                  ...b,
                  config: checkSection(b.config as unknown as SiteSection, where) as object,
                }
              : b
          )
        : result.data;
  }
  return config;
}

/** Checks a design that arrives from outside. Throws DesignError with a readable reason. */
export function parseDesign(input: unknown): SiteDesign {
  if (JSON.stringify(input ?? null).length > MAX_BYTES)
    throw new DesignError("الموقع أكبر من المسموح. قلل النصوص أو الأقسام.");
  const result = designShape.safeParse(upgradeDesign(input));
  if (!result.success) throw new DesignError(firstIssue(result.error));
  const design = result.data as SiteDesign;

  const paths = design.pages.map((p) => p.path);
  const twice = paths.find((p, i) => paths.indexOf(p) !== i);
  if (twice) throw new DesignError(`عنوان مكرر: ${twice}`);
  const unsafe = findUnsafe(design);
  if (unsafe) throw new DesignError(`عنوان غير صالح، أو ملف لم يكتمل رفعه: ${unsafe}`);

  return {
    ...design,
    header: checkSection(design.header, "الهيدر"),
    footer: checkSection(design.footer, "الفوتر"),
    floating: checkSection(design.floating, "الأزرار العائمة"),
    chat: checkSection(design.chat, "المحادثة"),
    pages: design.pages.map((page) => ({
      ...page,
      sections: page.sections.map((s) => checkSection(s, page.title.ar || page.path)),
    })),
  };
}

// ─── Older designs ─────────────────────────────────────────────────────────────

type Json = Record<string, unknown>;
/**
 * One step for each change of shape: UPGRADES[1] turns version 1 into 2. A new
 * option needs no step, because a missing option means its default.
 */
const UPGRADES: Record<number, (design: Json) => Json> = {};

/** Brings a saved design to today's shape. Throws on one from a newer app. */
export function upgradeDesign(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  let design = input as Json;
  let version = Number(design.schemaVersion);
  if (version > SCHEMA_VERSION)
    throw new DesignError("هذا الموقع محفوظ بنسخة أحدث من النظام. حدّث النظام أولًا.");
  for (; version < SCHEMA_VERSION; version++)
    design = { ...UPGRADES[version](design), schemaVersion: version + 1 };
  return Array.isArray(design.pages)
    ? ensureRequiredPages(design as unknown as SiteDesign)
    : design;
}

/** A design from our own database: it was checked when it was saved. */
export const readDesign = (json: unknown) => upgradeDesign(json) as SiteDesign;

// ─── Publishing ────────────────────────────────────────────────────────────────

const mapSections = (design: SiteDesign, change: (s: SiteSection) => SiteSection): SiteDesign => ({
  ...design,
  header: change(design.header),
  footer: change(design.footer),
  floating: change(design.floating),
  chat: change(design.chat),
  pages: design.pages.map((p) => ({ ...p, sections: p.sections.map(change) })),
});

const fullConfig = (section: SiteSection): ConfigValues => {
  const { design, variant } = lookUp(section)!;
  return { ...design.defaults, ...variant.config, ...(section.config as ConfigValues) };
};

/**
 * Writes out every option, so changing a component's defaults later does not
 * change a site that is already live.
 */
export function freezeDesign(design: SiteDesign): SiteDesign {
  const freeze = (section: SiteSection): SiteSection => {
    const frozen = freezeOne(section);
    if (!section.screens || !lookUp(section)) return frozen;
    // A smaller screen's design is written out whole too, from what it draws.
    const screens: SiteSection["screens"] = {};
    for (const screen of ["tablet", "phone"] as const)
      if (section.screens[screen]) {
        const drawn = freezeOne(sectionOn(section, screen, finder(section.component)));
        screens[screen] = { variant: drawn.variant!, config: drawn.config };
      }
    return { ...frozen, screens };
  };
  const freezeOne = (section: SiteSection): SiteSection => {
    const found = lookUp(section);
    if (!found) return section;
    const config = fullConfig(section);
    for (const field of found.design.fields)
      if (field.type === "blocks")
        config[field.key] = (config[field.key] as Block[]).map((b) =>
          b.type === "component"
            ? { ...b, config: { ...freeze(b.config as unknown as SiteSection) } }
            : b
        );
    return { ...section, variant: found.variant.id, config };
  };
  return mapSections(design, freeze);
}

/** Every "component/variant" a design draws, hidden sections included. */
export function usedVariants(design: SiteDesign): string[] {
  const used = new Set<string>();
  const note = (section: SiteSection): SiteSection => {
    const found = lookUp(section);
    used.add(`${section.component}/${found?.variant.id ?? section.variant}`);
    for (const own of Object.values(section.screens ?? {}))
      if (own) used.add(`${section.component}/${own.variant}`);
    if (found)
      for (const field of found.design.fields)
        if (field.type === "blocks")
          for (const b of fullConfig(section)[field.key] as Block[])
            if (b.type === "component") note(b.config as unknown as SiteSection);
    return section;
  };
  mapSections(design, note);
  return [...used];
}

// ─── Drawing ───────────────────────────────────────────────────────────────────

/** A section ready to draw: the design by name, and every option filled in. */
export interface ResolvedSection {
  design: string;
  config: ConfigValues;
  own?: Partial<SiteData>;
  /** Its place in the saved page. */
  index: number;
  /**
   * Set when screen sizes differ: each look with the sizes that show it. The
   * design and config above are then the computer's (or the first shown), for
   * what reads the page (its title, its picture, its anchors).
   */
  copies?: { on: Screen[]; design: string; config: ConfigValues; dark?: ConfigValues | null }[];
  /** Pictures and colours used instead in dark mode; absent when there are none. */
  dark?: ConfigValues | null;
}

/** A component's variants, as the screen sizes switch between them. */
const finder =
  (component: string) =>
  (variant: string | undefined): VariantShape | null => {
    const found = lookUp({ component, variant });
    return found
      ? { id: found.variant.id, config: found.variant.config, fields: found.design.fields }
      : null;
  };

/** Takes out records that do not exist (any more), and ids of other clinics. */
function cleanRecords(fields: Field[], config: ConfigValues, data: SiteData): ConfigValues {
  const services = new Set(data.services.map((s) => s.id));
  const known = (ids: string[]) => ids.filter((x) => services.has(x));
  const clean: ConfigValues = { ...config };
  for (const field of fields) {
    const value = config[field.key];
    if (value == null) continue;
    if (field.type === "records" || field.type === "record") {
      const ids = new Set((data[field.from] as { id: string }[]).map((r) => r.id));
      clean[field.key] =
        field.type === "record"
          ? ids.has(value as string)
            ? value
            : null
          : (value as string[]).filter((x) => ids.has(x));
    } else if (field.type === "points")
      clean[field.key] = (value as { serviceIds: string[] }[]).map((p) => ({
        ...p,
        serviceIds: known(p.serviceIds),
      }));
    else if (field.type === "quiz")
      clean[field.key] = (value as { options: { serviceIds: string[] }[] }[]).map((q) => ({
        ...q,
        options: q.options.map((o) => ({ ...o, serviceIds: known(o.serviceIds) })),
      }));
  }
  return clean;
}

/** null = nothing to show: hidden, unknown, or built on a list that is empty. */
export function resolveSection(
  section: SiteSection,
  data: SiteData,
  index = 0
): ResolvedSection | null {
  if (section.hidden || !lookUp(section)) return null;
  const looks = screenGroups(section, finder(section.component)).flatMap(({ on, section: s }) => {
    const drawn = resolveOne(s, data);
    return drawn ? [{ on, ...drawn }] : [];
  });
  if (!looks.length) return null;
  const main = looks.find((l) => l.on.includes("desktop")) ?? looks[0];
  const everywhere = looks.length === 1 && main.on.length === SCREENS.length;
  return {
    design: main.design,
    config: main.config,
    ...(main.dark && { dark: main.dark }),
    own: section.own,
    index,
    ...(!everywhere && { copies: looks }),
  };
}

/** One look of a section, every option filled in. */
function resolveOne(
  section: SiteSection,
  data: SiteData
): { design: string; config: ConfigValues; dark?: ConfigValues | null } | null {
  const found = lookUp(section);
  if (!found) return null;
  const { design } = found;
  const dark = darkValues(design.fields, section.dark);
  const shown = section.own ? { ...data, ...section.own } : data;
  if (design.needs && !(shown[design.needs] as unknown[]).length) return null;
  const config = cleanRecords(design.fields, fullConfig(section), shown);
  for (const field of design.fields)
    if (field.type === "blocks")
      config[field.key] = (config[field.key] as Block[]).flatMap((b) => {
        if (b.type !== "component") return [b];
        const inner = resolveSection(b.config as unknown as SiteSection, shown);
        return inner ? [{ ...b, config: { ...inner } }] : [];
      });
  return { design: design.id, config, ...(dark && { dark }) };
}
