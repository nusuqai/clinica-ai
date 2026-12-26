// Fails when code in apps/web would run server code of its own: anything of packages/core
// that reaches the database, or lives in its server/ or agent/ folder. The web app gets its
// data from the API; `import type` is fine. Part of `npm run lint`.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const core = path.join(root, "packages/core/src/");
const web = path.join(root, "apps/web/");
const database = path.join(core, "lib/prisma.ts");

function resolve(from, name) {
  const base = name.startsWith("@clinica/core/")
    ? core + name.slice("@clinica/core/".length)
    : name.startsWith("@/")
      ? web + name.slice(2)
      : name.startsWith(".")
        ? path.resolve(path.dirname(from), name)
        : null;
  if (!base) return null;
  const candidates = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => base + end);
  return candidates.find((file) => fs.statSync(file, { throwIfNoEntry: false })?.isFile()) ?? null;
}

/** Imports that are gone once compiled. */
function isTypeOnly(node) {
  if (ts.isExportDeclaration(node)) return node.isTypeOnly;
  const clause = node.importClause;
  if (!clause) return false;
  if (clause.isTypeOnly) return true;
  const names = clause.namedBindings;
  return (
    !clause.name &&
    !!names &&
    ts.isNamedImports(names) &&
    names.elements.length > 0 &&
    names.elements.every((e) => e.isTypeOnly)
  );
}

const cache = new Map();
/** The files `file` loads when it runs: `[name, path]`. */
function importsOf(file) {
  if (cache.has(file)) return cache.get(file);
  const found = [];
  const add = (literal) => {
    const target = resolve(file, literal.text);
    if (target) found.push([literal.text, target]);
  };
  const visit = (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      if (!isTypeOnly(node)) add(node.moduleSpecifier);
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      add(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  };
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = fs.readFileSync(file, "utf8");
  visit(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind));
  cache.set(file, found);
  return found;
}

function reachesDatabase(file, seen = new Set()) {
  if (file === database) return true;
  if (seen.has(file)) return false;
  seen.add(file);
  return importsOf(file).some(([, target]) => reachesDatabase(target, seen));
}

const isServerCode = (file) =>
  file.startsWith(path.join(core, "server/")) ||
  file.startsWith(path.join(core, "agent/")) ||
  (file.startsWith(core) && reachesDatabase(file));

const problems = [];
let checked = 0;
for (const entry of fs.readdirSync(web, { recursive: true, withFileTypes: true })) {
  const file = path.join(entry.parentPath, entry.name);
  const inside = path.relative(web, file);
  if (!entry.isFile() || !/\.tsx?$/.test(file) || /^(node_modules|\.next)/.test(inside)) continue;
  checked++;
  for (const [name, target] of importsOf(file)) {
    if (isServerCode(target)) problems.push(`apps/web/${inside}: ${name}`);
  }
}

if (checked < 100) problems.push(`only ${checked} files checked: is apps/web still there?`);
if (problems.length) {
  console.error("Server code in the web app. Get it from the API (docs/api.md), or import type:");
  console.error(problems.map((p) => `  ${p}`).join("\n"));
  process.exit(1);
}
console.log(`✔ ${checked} web files, none runs server code`);
