import { Suspense } from "react";
import { LayoutDashboard, Receipt, Trophy } from "lucide-react";
import { requirePlatformAdmin } from "@/lib/auth";
import type { getAiAnalytics } from "@clinica/core/server/services/platformAiAnalytics";
import { load, withQuery } from "@/lib/api";
import { parseAiRange, aiRangeParams } from "@clinica/core/lib/platform/ai-range";
import PageHeader from "@/components/admin/page-header";
import LinkTabs from "@/components/general/link-tabs";
import { Await } from "@/components/general/await";
import RangePicker from "@/app/platform/_components/ai/range-picker";
import {
  ConversationEconomics,
  CostDetail,
  HeadlineFigures,
  TrendAndUnits,
} from "@/app/platform/_components/ai/ai-sections";
import { FigureGroup } from "@/app/platform/_components/ai/figures";
import ClinicRanking from "@/app/platform/_components/ai/clinic-ranking";
import AttentionList from "@/app/platform/_components/ai/attention-list";
import { AiAnalyticsSkeleton } from "@/app/platform/_components/ai/skeleton";

interface PageProps {
  searchParams: Promise<{ tab?: string; range?: string; from?: string; to?: string }>;
}

const TABS = ["overview", "cost", "clinics"] as const;
type Tab = (typeof TABS)[number];

/**
 * Platform-wide AI consumption: what clinics were charged (units) against what
 * it cost us (USD), for any window. Three tabs, one question each — how much
 * and how is it trending; where does the money go; which clinics.
 */
export default async function PlatformAiPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const range = parseAiRange(sp);
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "overview";
  // The admin check rides on the data promise instead of blocking the shell:
  // nothing before the <Suspense> is awaited, so a tab or range switch commits
  // (and the URL updates) at once. The shell itself shows no data. The check
  // stays here because a ?tab= switch renders this page without its layout.
  const analytics = requirePlatformAdmin().then(() =>
    load<typeof getAiAnalytics>(withQuery("platform/ai", aiRangeParams(range)))
  );

  const href = (t: Tab) =>
    `/platform/ai?${new URLSearchParams({ ...aiRangeParams(range), tab: t })}`;

  return (
    <div>
      <PageHeader
        title="استهلاك الذكاء الاصطناعي"
        subtitle="الوحدات التي خُصمت من العيادات مقابل ما كلّفنا تشغيلها فعلاً."
      />
      <div className="mb-6">
        <RangePicker range={range} />
      </div>

      <LinkTabs
        value={tab}
        tabs={[
          {
            value: "overview",
            label: "نظرة عامة",
            href: href("overview"),
            icon: <LayoutDashboard />,
          },
          { value: "cost", label: "التكلفة والتوكنز", href: href("cost"), icon: <Receipt /> },
          { value: "clinics", label: "ترتيب العيادات", href: href("clinics"), icon: <Trophy /> },
        ]}
        skeletons={{
          overview: <AiAnalyticsSkeleton />,
          cost: <AiAnalyticsSkeleton />,
          clinics: <AiAnalyticsSkeleton />,
        }}
      >
        <Suspense key={`${tab}:${range.from}:${range.to}`} fallback={<AiAnalyticsSkeleton />}>
          <Await promise={analytics}>
            {(a) => (
              <div className="space-y-4">
                {tab === "overview" && (
                  <>
                    <HeadlineFigures a={a} />
                    <TrendAndUnits a={a} scope="platform" />
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                      <ConversationEconomics a={a} className="xl:col-span-2" />
                      <FigureGroup
                        title="تحتاج انتباهاً"
                        hint="عيادات المساعد فيها متوقف أو على وشك"
                      >
                        <AttentionList clinics={a.clinics} />
                      </FigureGroup>
                    </div>
                  </>
                )}
                {tab === "cost" && (
                  <>
                    <HeadlineFigures a={a} />
                    <CostDetail a={a} />
                  </>
                )}
                {tab === "clinics" && (
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <FigureGroup
                      title="ترتيب العيادات"
                      hint="الاستهلاك خلال الفترة المحددة، والرصيد كما هو الآن"
                      className="xl:col-span-2"
                    >
                      <ClinicRanking clinics={a.clinics} />
                    </FigureGroup>
                    <FigureGroup title="تحتاج انتباهاً" hint="عيادات المساعد فيها متوقف أو على وشك">
                      <AttentionList clinics={a.clinics} />
                    </FigureGroup>
                  </div>
                )}
              </div>
            )}
          </Await>
        </Suspense>
      </LinkTabs>
    </div>
  );
}
