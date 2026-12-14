import type { MetadataRoute } from "next";
import { clinicOrigin, rootOrigin } from "@/lib/clinic-url";
import { getTenantSlug } from "@/lib/tenant";

// Public pages are open to search engines; dashboards, the patient's own
// pages, draft previews and the API are not.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const slug = await getTenantSlug();
  const origin = slug ? clinicOrigin(slug) : rootOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/doctor",
          "/platform",
          "/api/",
          "/auth/",
          "/site-preview/",
          "/me",
          "/profile",
          "/appointments",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
