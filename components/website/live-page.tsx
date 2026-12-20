import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import {
  anchorsOf,
  pagePaths,
  resolveFrame,
  topHeading,
  type HostSite,
  type LivePage as Page,
} from "@/server/services/liveSite";
import { structuredData } from "@/server/services/liveSiteSeo";
import { LiveSite } from "./live-site";

async function visitorOf() {
  const user = await getCurrentUser();
  return user && { name: user.profile.fullName ?? "" };
}

/** Text inside a script tag must not be able to close it. */
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** One page of a clinic's website, with what search engines read about it. */
export async function LivePage({ live }: { live: Page }) {
  const { site, page, path, record, all, data, sections, extras } = live;
  const graph = { "@context": "https://schema.org", "@graph": structuredData(live) };
  return (
    <>
      {!page.bare && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(graph) }} />
      )}
      <LiveSite
        key={path}
        theme={site.design.theme}
        path={path}
        title={page.title.ar}
        info={{
          pages: pagePaths(site),
          anchors: anchorsOf(sections),
          alts: extras.alts,
          user: await visitorOf(),
        }}
        data={data}
        record={record}
        frame={page.bare ? null : resolveFrame(site, all)}
        sections={sections}
        topHeading={topHeading(sections)}
        preview={!site.publishedAt}
      />
    </>
  );
}

/** An address the website does not have, inside the website's own frame. */
export async function LiveNotFound({ site, all }: { site: HostSite; all: Page["all"] }) {
  return (
    <LiveSite
      theme={site.design.theme}
      path="/404"
      title="الصفحة غير موجودة"
      info={{ pages: pagePaths(site), anchors: [], alts: {}, user: await visitorOf() }}
      data={all}
      record={null}
      frame={resolveFrame(site, all)}
      sections={[]}
      topHeading="own"
      preview={!site.publishedAt}
    >
      <div className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-5 px-5 py-24 text-center">
        <h1 className="site-heading text-[length:var(--step-5)] text-heading">الصفحة غير موجودة</h1>
        <p className="text-[length:var(--step-1)]">
          ربما تغيّر عنوانها أو لم تعد متاحة. ابدأ من الصفحة الرئيسية، أو اختر من القائمة.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center rounded-xl bg-primary px-7 font-bold text-primary-foreground"
        >
          الصفحة الرئيسية
        </Link>
      </div>
    </LiveSite>
  );
}
