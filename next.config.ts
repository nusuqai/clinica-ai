import type { NextConfig } from "next";

function mediaHost() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return [];
  return [new URL("/storage/v1/object/public/website-media/**", url)];
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Titles and descriptions come with the first part of every page, for every
  // reader: Next would otherwise send them late to most search engines.
  htmlLimitedBots: /.*/,
  // Smaller copies of the pictures uploaded for clinic websites.
  images: { remotePatterns: mediaHost() },
  // NOTE (Phase 4): the AI agent / WhatsApp proxy rewrites will be reintroduced
  // here once the agent integration lands. The old Vite `/clinica` proxy lived
  // in vercel.json and is intentionally dropped for now.
};

export default nextConfig;
