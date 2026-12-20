import Link from "next/link";
import { LiveNotFound } from "@/components/website/live-page";
import { getHostSite } from "@/server/services/liveSite";
import { getPublicSiteData } from "@/server/services/websiteData";

export default async function NotFound() {
  const site = await getHostSite();
  if (site) return <LiveNotFound site={site} all={await getPublicSiteData(site.clinic.id)} />;
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <h1 className="font-heading text-2xl font-bold text-foreground">الصفحة غير موجودة</h1>
      <p className="font-sans text-sm text-muted-foreground">
        تأكد من العنوان، أو ابدأ من الصفحة الرئيسية.
      </p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 font-sans text-sm font-medium text-primary-foreground"
      >
        الصفحة الرئيسية
      </Link>
    </main>
  );
}
