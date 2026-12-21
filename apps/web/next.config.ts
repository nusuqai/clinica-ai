import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Shared code is compiled from source (tsconfig `paths`), so editing it hot-reloads.
  transpilePackages: ["@clinica/core"],
  // Trace server files from the monorepo root: core and node_modules live there.
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
};

export default nextConfig;
