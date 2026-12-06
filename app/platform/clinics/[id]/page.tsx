import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import {
  BarChart3,
  Bot,
  BookOpen,
  Coins,
  HeartPulse,
  Info,
  MessageCircle,
  BookMarked,
} from "lucide-react";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseAiRange } from "@/lib/platform/ai-range";
import { getAiAnalytics } from "@/server/services/platformAiAnalytics";
import { getPlatformKnowledgeOverview } from "@/server/services/knowledgeOverview";
import { getPlatformAiAgentsOverview } from "@/server/services/aiAgents";
import { getPlatformWhatsappOverview } from "@/server/services/whatsappOverview";
import { countAnswersByQuestion, getClinicForm } from "@/server/services/health-profile";
import { getClinicAiStatus } from "@/server/services/aiCredit";
import LinkTabs from "@/components/general/link-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import AiSettingsForm from "@/components/admin/ai/ai-settings-form";
import { RememberClinic } from "@/app/platform/_components/recent-clinics";
import { FigureGroup } from "@/app/platform/_components/ai/figures";
import RangePicker from "@/app/platform/_components/ai/range-picker";
import {
  ByAgent,
  ConversationEconomics,
  CostDetail,
  HeadlineFigures,
  TrendAndUnits,
} from "@/app/platform/_components/ai/ai-sections";
import { AiAnalyticsSkeleton } from "@/app/platform/_components/ai/skeleton";
import ClinicHeader from "./_components/clinic-header";
import InfoForm from "./_components/info-form";
import UnitsPanel from "./_components/units-panel";
import KnowledgeManager from "./_components/knowledge-manager";
import AgentsManager from "./_components/agents-manager";
import HealthProfileBuilder from "./_components/health-profile-builder";
import WhatsappManager from "./_components/whatsapp/whatsapp-manager";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; range?: string; from?: string; to?: string }>;
}

const TABS = [
  { value: "info", label: "البيانات", icon: <Info /> },
  { value: "knowledge", label: "قاعدة المعرفة", icon: <BookOpen /> },
  { value: "health", label: "ملف المريض", icon: <HeartPulse /> },
  { value: "whatsapp", label: "واتساب", icon: <MessageCircle /> },
  { value: "agents", label: "المساعد الذكي", icon: <Bot /> },
  { value: "ai", label: "الاستهلاك", icon: <BarChart3 /> },
  { value: "units", label: "الوحدات", icon: <Coins /> },
] as const;
type Tab = (typeof TABS)[number]["value"];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Everything about one clinic, in tabs. Only the open tab's data is fetched;
 * switching tabs is a URL change (?tab=), so any tab can be linked to directly.
 */
export default async function PlatformClinicPage({ params, searchParams }: PageProps) {
  await requirePlatformAdmin();
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.value === sp.tab) ? (sp.tab as Tab) : "info";

  const clinic = await prisma.clinic.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      logoUrl: true,
      isActive: true,
      kind: true,
      aiCredit: { select: { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true } },
    },
  });
  if (!clinic) notFound();

  return (
    <div>
      <RememberClinic clinic={{ id: clinic.id, name: clinic.name, logoUrl: clinic.logoUrl }} />
      <ClinicHeader
        clinic={{
          id: clinic.id,
          name: clinic.name,
          slug: clinic.slug,
          logoUrl: clinic.logoUrl,
          isActive: clinic.isActive,
          kind: clinic.kind,
          unitBalance: clinic.aiCredit?.unitBalance ?? 0,
          lowUnitsThreshold: clinic.aiCredit?.lowUnitsThreshold ?? 50,
          aiEnabled: clinic.aiCredit?.aiEnabled ?? true,
        }}
      />

      <LinkTabs
        value={tab}
        tabs={TABS.map((t) => ({ ...t, href: `/platform/clinics/${id}?tab=${t.value}` }))}
        skeletons={Object.fromEntries(
          TABS.map((t) => [
            t.value,
            t.value === "ai" ? <AiAnalyticsSkeleton key="s" /> : <TabSkeleton key="s" />,
          ])
        )}
      >
        <Suspense key={tab} fallback={tab === "ai" ? <AiAnalyticsSkeleton /> : <TabSkeleton />}>
          {tab === "info" && (
            <FigureGroup title="البيانات الأساسية" className="max-w-3xl">
              <InfoForm
                clinic={{
                  id: clinic.id,
                  name: clinic.name,
                  description: clinic.description,
                  logoUrl: clinic.logoUrl,
                  kind: clinic.kind,
                }}
              />
            </FigureGroup>
          )}
          {tab === "knowledge" && <KnowledgeTab clinicId={id} />}
          {tab === "health" && <HealthTab clinicId={id} />}
          {tab === "whatsapp" && <WhatsappTab clinicId={id} />}
          {tab === "agents" && <AgentsTab clinicId={id} />}
          {tab === "ai" && <AiTab clinicId={id} params={sp} />}
          {tab === "units" && <UnitsPanel clinicId={id} />}
        </Suspense>
      </LinkTabs>
    </div>
  );
}

function TabSkeleton() {
  return <Skeleton className="h-96 rounded-2xl" />;
}

async function KnowledgeTab({ clinicId }: { clinicId: string }) {
  const { clinics } = await getPlatformKnowledgeOverview(clinicId);
  return (
    <FigureGroup
      title="قاعدة المعرفة"
      hint="المستندات التي يعتمد عليها المساعد في الإجابة. يرى مدير العيادة نسخة للاطّلاع فقط."
    >
      <KnowledgeManager clinicId={clinicId} docs={clinics[0]?.docs ?? []} />
    </FigureGroup>
  );
}

async function HealthTab({ clinicId }: { clinicId: string }) {
  const [sections, answerCounts] = await Promise.all([
    getClinicForm(clinicId, { includeArchived: true }),
    countAnswersByQuestion(clinicId),
  ]);
  return (
    <FigureGroup
      title="ملف المريض"
      hint="الأسئلة المطلوبة تُطلب من المريض قبل أول حجز. حذف سؤال أُجيب عليه يؤرشفه وتبقى الإجابات السابقة محفوظة."
    >
      <HealthProfileBuilder clinicId={clinicId} sections={sections} answerCounts={answerCounts} />
    </FigureGroup>
  );
}

async function WhatsappTab({ clinicId }: { clinicId: string }) {
  const { clinics } = await getPlatformWhatsappOverview(clinicId);
  const c = clinics[0];
  return (
    <FigureGroup title="واتساب" hint="الرقم الرسمي (Cloud API) وأرقام واتساب ويب لهذه العيادة.">
      <div className="-mt-2 mb-4 flex justify-end">
        <Link
          href="/platform/whatsapp/guide"
          className="inline-flex items-center gap-1.5 font-sans text-sm text-primary hover:underline"
        >
          <BookMarked className="h-4 w-4" />
          دليل الإعداد
        </Link>
      </div>
      <WhatsappManager
        clinicId={clinicId}
        numbers={c?.numbers ?? []}
        branches={c?.branches ?? []}
        appUrl={process.env.APP_URL ?? ""}
      />
    </FigureGroup>
  );
}

async function AgentsTab({ clinicId }: { clinicId: string }) {
  const [{ clinics }, status, settings] = await Promise.all([
    getPlatformAiAgentsOverview(clinicId),
    getClinicAiStatus(clinicId),
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { debounceSeconds: true } }),
  ]);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <FigureGroup
        title="الموظفون الآليون"
        hint="لكل موظف اسم وشخصية ودوام. خارج الدوام — أو بلا موظفين — لا يردّ المساعد وتُحوَّل الرسالة لفريق العيادة."
        className="xl:col-span-3"
      >
        <AgentsManager clinicId={clinicId} agents={clinics[0]?.agents ?? []} />
      </FigureGroup>
      <div className="xl:col-span-2">
        <AiSettingsForm
          platformClinicId={clinicId}
          initialEnabled={status.aiEnabled}
          initialVoiceReplyEnabled={status.voiceReplyEnabled}
          initialImageAnalysisEnabled={status.imageAnalysisEnabled}
          initialImageAutoReplyEnabled={status.imageAutoReplyEnabled}
          initialDebounceSeconds={settings?.debounceSeconds ?? 15}
          unitBalance={status.unitBalance}
          lowUnits={status.lowUnits}
          sufficient={status.sufficient}
        />
      </div>
    </div>
  );
}

async function AiTab({
  clinicId,
  params,
}: {
  clinicId: string;
  params: { range?: string; from?: string; to?: string };
}) {
  const range = parseAiRange(params);
  const a = await getAiAnalytics(range, clinicId);
  return (
    <div className="space-y-4">
      <RangePicker range={range} />
      <HeadlineFigures a={a} />
      <TrendAndUnits a={a} scope="clinic" />
      <ConversationEconomics a={a} />
      <CostDetail a={a} />
      <ByAgent a={a} />
    </div>
  );
}
