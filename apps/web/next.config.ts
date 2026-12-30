import path from "node:path";
import type { NextConfig } from "next";

// The NestJS API (apps/api). Read when the app is BUILT, so production builds need
// it too, unless the proxy in front already sends these paths to the API.
const apiUrl = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't write an AGENTS.md: this project's rules are in CLAUDE.md.
  agentRules: false,
  // Shared code is compiled from source (tsconfig `paths`), so editing it hot-reloads.
  transpilePackages: ["@clinica/core"],
  // Paths the API has taken over. The browser stays on the clinic's own host, so
  // the session cookie goes along and there is no CORS.
  async rewrites() {
    return [
      "/api/realtime",
      "/api/auth/:path*",
      "/api/agent/:path*",
      "/api/meta/:path*",
      "/api/evolution/:path*",
      "/api/quick-replies/:path*",
      "/api/inbox/:path*",
      "/api/attachments/:path*",
      "/api/operation-attachments/:path*",
      "/api/exports",
    ].map((source) => ({ source, destination: apiUrl + source }));
  },
  experimental: {
    agentUpgrade: false,
    // The chat answers with its whole reply at once, which can take a minute.
    proxyTimeout: 120_000,
    // Voice recordings: 25 MB, plus the form around them.
    proxyClientMaxBodySize: 26 * 1024 * 1024,
  },
  // Links emailed before accounts moved here no longer work: say so.
  async redirects() {
    return [{ source: "/auth/confirm", destination: "/auth/error", permanent: false }];
  },
  // Trace server files from the monorepo root: core and node_modules live there.
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
};

export default nextConfig;
