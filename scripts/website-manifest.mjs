/**
 * Writes what the server needs to know about the website components.
 *
 * The components are browser code, so server code cannot read their options.
 * This script loads the registry once and writes:
 *   lib/website/manifest.json               components, variants, options, defaults
 *   components/website/designs.generated.tsx  one lazy import per design, so a
 *                                           page only downloads what it shows
 *
 *   npm run website:manifest          after changing a component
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
