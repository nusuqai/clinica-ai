// `npm run api`: compiles the API and restarts it on every change. A script rather than
// `a & b`, which on Windows waits for `a` to end.
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const tsc = createRequire(import.meta.url).resolve("typescript/bin/tsc");
const node = process.execPath;
const built = spawnSync(node, [tsc, "-b"], { stdio: "inherit" });
if (built.status) process.exit(built.status);

const children = [
  spawn(node, [tsc, "-b", "--watch", "--preserveWatchOutput"], { stdio: "inherit" }),
  spawn(node, ["--watch", "dist/main.js"], { stdio: "inherit" }),
];
const stop = () => children.forEach((child) => child.kill());
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, stop);
for (const child of children) child.on("exit", stop);
