/**
 * Writes what the server needs to know about the website components.
 *
 * The components are browser code, so server code cannot read their options.
 * This script loads the registry once and writes:
 *   lib/website/manifest.json               components, variants, options, defaults
 *   components/website/designs.generated.tsx  one lazy import per design, so a
 *                                           page only downloads what it shows
 *
 *   lib/website/inert.json                  options each variant does not use
 *
 * and checks every "show only when" rule (a field's `when`).
 *
 *   npm run website:manifest          after changing a component
 *   npm run website:manifest -- --suggest   also lists options that look as if
 *                                     they need a "show only when" rule
 *   npm run website:manifest:check    part of "build": fails when the files are
 *                                     out of date, or when a component or variant
 *                                     that a site may use was removed. Mark it
 *                                     `retired: true` instead; delete it only when
 *                                     "استخدام المكونات" shows no site using it,
 *                                     with: npm run website:manifest -- --allow-removal
 */
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import Module, { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));
const check = process.argv.includes("--check");
const allowRemoval = process.argv.includes("--allow-removal");

// Lets plain Node load the project's TypeScript: JSX, "@/…" and ignored CSS.
// Server actions are only called by a page, so they are left empty here.
const compile = (module, file) => {
  if (relative(root, file).split(sep).join("/").startsWith("server/")) return;
  module._compile(
    ts.transpileModule(readFileSync(file, "utf8"), {
      fileName: file,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText,
    file
  );
};
Module._extensions[".ts"] = compile;
Module._extensions[".tsx"] = compile;
Module._extensions[".css"] = () => {};
const locate = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  const base = request.startsWith("@/")
    ? join(root, request.slice(2))
    : request.startsWith(".") && parent?.filename
      ? resolve(dirname(parent.filename), request)
      : null;
  if (base)
    for (const file of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts")])
      if (existsSync(file) && statSync(file).isFile()) return file;
  return locate.call(this, request, parent, ...rest);
};

const registryFile = join(root, "components/website/registry.ts");
const { SITE_COMPONENTS } = require(registryFile);

/** What the file of each design says about the page around it. */
const sources = new Map(
  [...readFileSync(registryFile, "utf8").matchAll(/import \{ (\w+) \} from "(\.[^"]+)";/g)].map(
    ([, name, from]) => {
      const file = join(dirname(registryFile), from);
      return [
        require(file)[name]?.id,
        existsSync(`${file}.tsx`) ? readFileSync(`${file}.tsx`, "utf8") : "",
      ];
    }
  )
);
const designs = {};
const components = SITE_COMPONENTS.map(({ id, group, name, description, retired, variants }) => ({
  id,
  group,
  name,
  description,
  ...(retired && { retired }),
  variants: variants.map(({ id, name, design, config, retired }) => {
    const { Component: _, ...rest } = design;
    const source = sources.get(design.id) ?? "";
    designs[design.id] = {
      ...rest,
      anchor: source.match(/<Section\s[^>]*?id="([a-z]+)"/)?.[1] ?? null,
      heads: source.includes("<SectionHead"),
    };
    return { id, name, design: design.id, config, ...(retired && { retired }) };
  }),
}));
const manifest = JSON.stringify({ components, designs }, null, 1) + "\n";

// ─── Options a variant does not use ────────────────────────────────────────────
//
// A design serves several variants, and many of its options matter only for
// some of them (a slider's speed, a photo column's width). The editor shows a
// variant only the options that change it. Found by drawing each variant with
// the sample clinic: an option is in use when the design reads it while drawing,
// or when changing it changes what is drawn. Every toggle and choice is also
// tried the other way, so an option that only matters once another is switched
// on still counts.
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const site = require(join(root, "components/website/site-root.tsx"));
const { SAMPLE_SITE } = require(join(root, "lib/website/sample-data.ts"));
const { PALETTES } = require(join(root, "lib/website/palettes.ts"));
const { DEFAULT_TYPE } = require(join(root, "lib/website/typography.ts"));
const THEME = {
  palette: PALETTES[0],
  type: DEFAULT_TYPE,
  motion: "none",
  darkMode: { enabled: false },
  brand: { logo: null, logoDark: null, icon: null, shareImage: null },
};
/** The same clinic without a single photo, where stand-in pictures appear. */
const strip = (value) =>
  Array.isArray(value)
    ? value.map(strip)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.entries(value).map(([k, v]) =>
            /image|photo|cover|logo|picture/i.test(k)
              ? [k, Array.isArray(v) ? [] : null]
              : [k, strip(v)]
          )
        )
      : value;
/** And with packages sold by the unit (laser pulses), where unit wording appears. */
const byUnit = {
  ...SAMPLE_SITE,
  packages: SAMPLE_SITE.packages.map((p) => ({
    ...p,
    items: p.items.map((i) => ({ ...i, unit: "unit" })),
  })),
};
const CLINICS = [SAMPLE_SITE, strip(SAMPLE_SITE), byUnit];
/**
 * Most of what these show waits for the visitor (an open menu, a chat window,
 * a finished booking), which drawing once cannot reach: they keep every option.
 */
const INTERACTIVE = new Set([
  "header",
  "floating",
  "chat",
  "booking",
  "quiz",
  "account",
  "my-account",
]);

/** Another value of the same kind, or undefined when there is no simple one. */
function other(field, value) {
  switch (field.type) {
    case "boolean":
      return !value;
    case "select": {
      const next = field.options.find((o) => o.value !== value);
      return next?.value;
    }
    case "number":
      return value === field.max ? field.min : field.max;
    case "text":
      return { ar: `${value?.ar ?? ""} تجربة`, en: `${value?.en ?? ""} test` };
    case "color":
      return value ? null : "#123456";
    case "image":
      return value ? null : "/landing/hero-suite.jpg";
    case "video":
      return value ? null : "/website-samples/lobby.mp4";
    case "imageView":
      return { desktop: { zoom: 200, x: 10 } };
    case "record":
      return value ? null : SAMPLE_SITE[field.from]?.[0]?.id;
    case "parts":
    case "links":
    case "actions":
    case "items":
    case "channels":
    case "records":
      return Array.isArray(value) && value.length > 1 ? value.slice(1) : undefined;
    default:
      return undefined;
  }
}

/** Draws a variant; the keys it read, and its HTML. */
function draw(component, design, config, data) {
  const read = new Set();
  let spread = null;
  const tracked = new Proxy(config, {
    get(target, key) {
      // The first read of each key after the object is listed is a copy ({ ...c }).
      if (spread?.has(key)) spread.delete(key);
      else if (typeof key === "string") read.add(key);
      return target[key];
    },
    ownKeys(target) {
      spread = new Set(Reflect.ownKeys(target));
      return Reflect.ownKeys(target);
    },
  });
  const record =
    component.only === "doctor"
      ? { kind: "doctor", doctor: data.doctors[0] }
      : { kind: "service", service: data.services[0] };
  const html = renderToStaticMarkup(
    React.createElement(
      site.SiteRoot,
      { theme: THEME, locale: "ar", path: "/" },
      React.createElement(
        site.CurrentRecordProvider,
        { value: record },
        React.createElement(
          site.SiteDataProvider,
          { value: data },
          React.createElement(design.Component, { config: tracked, data })
        )
      )
    )
  );
  // Ids from useId differ between draws; they say nothing about the options.
  return { read, html: html.replace(/«[^»]*»|:r[0-9a-z]+:|\bR[0-9a-zA-Z]{2,}\b/g, "") };
}

/** A variant as it opens, and with every empty picture and text filled in. */
function startsOf(variant) {
  const { design } = variant;
  const base = { ...design.defaults, ...variant.config };
  // An option about a picture matters only once there is one.
  const full = { ...base };
  for (const f of design.fields) {
    if (f.type === "image" && !full[f.key]) full[f.key] = "/landing/hero-suite.jpg";
    if (f.type === "video" && !full[f.key]) full[f.key] = "/website-samples/lobby.mp4";
    if (f.type === "text" && !full[f.key]?.ar) full[f.key] = { ar: "نص تجربة", en: "Test" };
  }
  return [base, full];
}

/** The toggles and choices other options can wait on, and their values. */
const controlsOf = (fields) =>
  fields
    .filter((f) => !f.shape && (f.type === "boolean" || f.type === "select"))
    .map((f) => ({
      key: f.key,
      values: f.type === "boolean" ? [true, false] : f.options.map((o) => o.value),
    }));

/** Whether a field's "show only when" holds for these values (as in lib/website/fields.ts). */
const holds = (when, values) => [when].flat().every((w) => w.in.includes(values[w.key]));

function inertOf(component, variant) {
  const { design } = variant;
  const fields = design.fields.filter((f) => !f.shape);
  // Each start with every toggle or choice the other way.
  const probes = [];
  for (const start of startsOf(variant)) {
    probes.push(start);
    for (const f of fields) {
      if (f.type === "boolean") probes.push({ ...start, [f.key]: !start[f.key] });
      if (f.type === "select")
        for (const o of f.options) {
          if (o.value !== start[f.key]) probes.push({ ...start, [f.key]: o.value });
        }
      if (f.type === "parts") probes.push({ ...start, [f.key]: f.options.map((o) => o.value) });
    }
  }
  const used = new Set();
  const runs = CLINICS.flatMap((data) =>
    probes.map((p) => {
      const d = draw(component, design, p, data);
      d.read.forEach((k) => used.add(k));
      return { p, data, html: d.html };
    })
  );
  const inert = [];
  for (const f of fields) {
    if (used.has(f.key)) continue;
    const changed = runs.some(({ p, data, html }) => {
      const value = other(f, p[f.key]);
      return (
        value === undefined || draw(component, design, { ...p, [f.key]: value }, data).html !== html
      );
    });
    if (!changed) inert.push(f.key);
  }
  return inert;
}

const quiet = console.error;
const inertMap = {};
for (const component of SITE_COMPONENTS)
  for (const variant of INTERACTIVE.has(component.id) ? [] : component.variants) {
    console.error = () => {};
    try {
      const inert = inertOf(component, variant);
      if (inert.length) inertMap[`${component.id}/${variant.id}`] = inert.sort();
    } catch (e) {
      console.error = quiet;
      console.warn(`Could not measure ${component.id}/${variant.id}: ${String(e).slice(0, 120)}`);
    } finally {
      console.error = quiet;
    }
  }
const inertJson = JSON.stringify(inertMap, null, 1) + "\n";

// ─── Options shown only while another is set a certain way ─────────────────────
//
// A field's `when` hides it while a toggle or choice is set otherwise. A rule
// must never hide an option that still changes the page, so each one is tried:
// with its condition not met, changing the option must draw the same page.
// With --suggest, the script also lists options that look as if they need one.

/** Each design once, with the component it belongs to and how its variants open. */
const byDesign = new Map();
for (const component of SITE_COMPONENTS)
  for (const variant of component.variants) {
    const entry = byDesign.get(variant.design.id) ?? {
      component,
      design: variant.design,
      starts: [],
      inert: null,
    };
    const parts = variant.design.fields.filter((f) => f.type === "parts");
    for (const s of startsOf(variant))
      entry.starts.push(
        s,
        // And with every part shown, since a part's options matter only while it is.
        ...(parts.length
          ? [
              {
                ...s,
                ...Object.fromEntries(parts.map((f) => [f.key, f.options.map((o) => o.value)])),
              },
            ]
          : [])
      );
    // An option counts as unused only when no variant of the design uses it.
    const idle = inertMap[`${component.id}/${variant.id}`] ?? [];
    entry.inert = entry.inert ? entry.inert.filter((k) => idle.includes(k)) : idle;
    byDesign.set(variant.design.id, entry);
  }

const pageOf = (entry, config, data) => {
  console.error = () => {};
  try {
    return draw(entry.component, entry.design, config, data).html;
  } finally {
    console.error = quiet;
  }
};

/** Whether changing a field, with everything else as given, changes the page. */
function moves(entry, config, field) {
  const value = other(field, config[field.key]);
  if (value === undefined) return null;
  return CLINICS.some(
    (data) => pageOf(entry, config, data) !== pageOf(entry, { ...config, [field.key]: value }, data)
  );
}

const wrongRules = [];
for (const entry of byDesign.values()) {
  const { design } = entry;
  const ruled = design.fields.filter((f) => f.when && !f.shape);
  if (!ruled.length) continue;
  const controls = controlsOf(design.fields);
  const probes = entry.starts.flatMap((s) => [
    s,
    ...controls.flatMap((c) => c.values.map((v) => ({ ...s, [c.key]: v }))),
  ]);
  for (const f of ruled) {
    const hidden = probes.find((p) => !holds(f.when, p) && moves(entry, p, f));
    if (hidden)
      wrongRules.push(
        `${design.id}: "${f.key}" is hidden while ${[f.when]
          .flat()
          .map((w) => `${w.key} = ${JSON.stringify(hidden[w.key])}`)
          .join(", ")}, but it still changes the page there.`
      );
  }
}
if (wrongRules.length) {
  console.error(`A "show only when" rule hides an option in use:\n  ${wrongRules.join("\n  ")}`);
  process.exit(1);
}

/** A page with no words on it: the section had nothing to show. */
const blank = (html) =>
  !html
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();

if (process.argv.includes("--suggest")) {
  const found = [];
  for (const entry of byDesign.values()) {
    if (INTERACTIVE.has(entry.component.id)) continue;
    const { design } = entry;
    const controls = controlsOf(design.fields);
    for (const f of design.fields) {
      if (f.shape || entry.inert.includes(f.key)) continue;
      for (const c of controls) {
        if (c.key === f.key || [f.when ?? []].flat().some((w) => w.key === c.key)) continue;
        // The values under which the sample clinic draws something to compare.
        const drawn = c.values.filter((v) =>
          entry.starts.some((s) =>
            CLINICS.some((d) => !blank(pageOf(entry, { ...s, [c.key]: v }, d)))
          )
        );
        // Those under which changing the option shows.
        const live = drawn.filter((v) =>
          entry.starts.some((s) => {
            const p = { ...s, [c.key]: v };
            return !f.when || holds(f.when, p) ? moves(entry, p, f) !== false : false;
          })
        );
        if (live.length && live.length < drawn.length)
          found.push(`${design.id}: "${f.key}" when ${c.key} in ${JSON.stringify(live)}`);
      }
    }
  }
  console.log(found.length ? found.join("\n") : "No option looks as if it needs a rule.");
}

const lazy = [
  ...readFileSync(registryFile, "utf8").matchAll(/import \{ (\w+) \} from "(\.[^"]+)";/g),
]
  .map(([, name, from]) => ({
    name,
    from,
    id: require(join(dirname(registryFile), from))[name]?.id,
  }))
  .filter(({ id }) => id in designs)
  .map(
    ({ name, from, id }) =>
      `  "${id}": dynamic(() =>\n    import("${from}").then((m) => m.${name}.Component as SectionComponent)\n  ),\n`
  );
if (lazy.length !== Object.keys(designs).length)
  throw new Error('A design in registry.ts is not imported as: import { name } from "./file";');
const code = `"use client";

// Written by scripts/website-manifest.mjs. Do not edit.

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ConfigValues } from "@/lib/website/fields";
import type { SectionProps } from "./define";

export type SectionComponent = ComponentType<SectionProps<ConfigValues>>;

/** Every design by its id, downloaded only where it is shown. */
export const DESIGNS: Record<string, SectionComponent | undefined> = {
${lazy.join("")}};
`;

const OUTPUT = [
  [join(root, "lib/website/manifest.json"), manifest],
  [join(root, "lib/website/inert.json"), inertJson],
  [join(root, "components/website/designs.generated.tsx"), code],
];
const read = (file) =>
  existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : null;

const before = read(OUTPUT[0][0]);
const ids = (m) => m.components.flatMap((c) => c.variants.map((v) => `${c.id}/${v.id}`));
const now = new Set(ids({ components }));
const removed = before ? ids(JSON.parse(before)).filter((id) => !now.has(id)) : [];
if (removed.length && !allowRemoval) {
  console.error(
    `Removed from the website registry: ${removed.join(", ")}.\n` +
      "Published sites may use them. Mark them `retired: true`, or see scripts/website-manifest.mjs."
  );
  process.exit(1);
}

if (check) {
  const old = OUTPUT.filter(([file, text]) => read(file) !== text);
  if (old.length) {
    console.error("The website components changed. Run: npm run website:manifest");
    process.exit(1);
  }
} else for (const [file, text] of OUTPUT) writeFileSync(file, text);
console.log(`Website manifest: ${components.length} components, ${now.size} variants.`);
