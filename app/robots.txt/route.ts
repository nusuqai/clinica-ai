import { clinicOrigin, rootOrigin } from "@/lib/clinic-url";
import { getTenantSlug } from "@/lib/tenant";

/** Areas behind a sign-in. The "$" keeps "/doctors" out of "/doctor". */
const PRIVATE = [
  ...["/admin", "/doctor$", "/doctor/", "/profile", "/appointments", "/account"],
  ...["/platform", "/api/", "/auth/", "/preview/"],
];

export async function GET() {
  const slug = await getTenantSlug();
  const lines = [
    "User-agent: *",
    "Allow: /",
    ...PRIVATE.map((path) => `Disallow: ${path}`),
    "",
    `Sitemap: ${slug ? clinicOrigin(slug) : rootOrigin()}/sitemap.xml`,
  ];
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
