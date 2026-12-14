import type { NextConfig } from "next";

// Clinic website images (photos, service pictures) live in the public Storage
// bucket; that is the only remote host the image optimizer serves.
const storage = (() => {
  try {
    return process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
      : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: storage
      ? [
          {
            protocol: storage.protocol === "http:" ? "http" : "https",
            hostname: storage.hostname,
            port: storage.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  // NOTE (Phase 4): the AI agent / WhatsApp proxy rewrites will be reintroduced
  // here once the agent integration lands. The old Vite `/clinica` proxy lived
  // in vercel.json and is intentionally dropped for now.
};

export default nextConfig;
