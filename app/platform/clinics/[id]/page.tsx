import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BookMarked } from "lucide-react";
import { Role } from "@prisma/client";
import { requirePlatformAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseAiRange } from "@/lib/platform/ai-range";
import { getAiAnalytics } from "@/server/services/platformAiAnalytics";
import { getPlatformKnowledgeOverview } from "@/server/services/knowledgeOverview";
import { getPlatformAiAgentsOverview } from "@/server/services/aiAgents";
import { getPlatformWhatsappOverview } from "@/server/services/whatsappOverview";
import { countAnswersByQuestion, getClinicForm } from "@/server/services/health-profile";
import { getClinicAiStatus } from "@/server/services/aiCredit";
import { getClinicAiProfile } from "@/server/services/clinicAiProfile";
import { listRoles, listTeamMembers } from "@/server/services/team";
import { listBranches } from "@/server/services/branches";
import AiSettingsForm from "@/components/admin/ai/ai-settings-form";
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
import { TabSkeleton } from "./_components/clinic-tabs";
import { clinicTab, type ClinicTab } from "./tabs";
import InfoForm from "./_components/info-form";
import ClinicTeam from "./_components/clinic-team";
import UnitsPanel from "./_components/units-panel";
import KnowledgeManager from "./_components/knowledge-manager";
import AgentsManager from "./_components/agents-manager";
import AiInstructionsForm from "./_components/ai-instructions-form";
import HealthProfileBuilder from "./_components/health-profile-builder";
import WhatsappManager from "./_components/whatsapp/whatsapp-manager";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; range?: string; from?: string; to?: string }>;
}

/**
 * The active tab's panel. The header and tab bar live in the [id] layout, which
 * a ?tab= switch doesn't re-render, so this page is all the server renders then.
 * Nothing is awaited before the <Suspense>, so the navigation (and the URL)
 * commits at once and the panel's data, auth check included, streams in.
 */
export default async function PlatformClinicPage({ params, searchParams }: PageProps) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab = clinicTab(sp.tab);

  return (
    <Suspense key={tab} fallback={tab === "ai" ? <AiAnalyticsSkeleton /> : <TabSkeleton />}>
      <TabPanel tab={tab} clinicId={id} sp={sp} />
    </Suspense>
  );
}

async function TabPanel({
  tab,
  clinicId,
  sp,
}: {
  tab: ClinicTab;
  clinicId: string;
  sp: { range?: string; from?: string; to?: string };
}) {
  // A ?tab= switch fetches this page without the layouts above it, so the
  // page has to check access itself.
  await requirePlatformAdmin();
  switch (tab) {
    case "info":
      return <InfoTab clinicId={clinicId} />;
    case "knowledge":
      return <KnowledgeTab clinicId={clinicId} />;
    case "health":
      return <HealthTab clinicId={clinicId} />;
    case "whatsapp":
      return <WhatsappTab clinicId={clinicId} />;
    case "agents":
      return <AgentsTab clinicId={clinicId} />;
    case "ai":
      return <AiTab clinicId={clinicId} params={sp} />;
    case "units":
      return <UnitsPanel clinicId={clinicId} />;
  }
}

async function InfoTab({ clinicId }: { clinicId: string }) {
  const [clinic, team, roles, branches] = await Promise.all([
    prisma.clinic.findUnique({
      where: { id: clinicId },
      select: {
        id: true,
        name: true,
        description: true,
        logoUrl: true,
        primaryColor: true,
        accentColor: true,
        kind: true,
      },
    }),
    listTeamMembers(clinicId),
    listRoles(clinicId),
    listBranches(clinicId, { activeOnly: true }),
  ]);
  if (!clinic) notFound();
  const branchName = new Map(branches.map((b) => [b.id, b.name]));
  const members = team.map((m) => ({
    id: m.id,
    fullName: m.fullName,
    email: m.email,
    hasSignedIn: m.hasSignedIn,
    isAdmin: m.role === Role.ADMIN,
    roleName: m.clinicRoleName,
    branchNames:
      m.role === Role.ADMIN || m.allBranches
        ? null
        : m.branchIds.map((id) => branchName.get(id) ?? "فرع غير نشط"),
  }));
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-5">
      <FigureGroup title="البيانات الأساسية" className="xl:col-span-3">
        <InfoForm clinic={clinic} />
      </FigureGroup>
      <FigureGroup
        title="فريق العيادة"
        hint="المدراء لهم الصلاحية الكاملة، والموظفون يعملون بأدوار العيادة في فروعهم."
        className="xl:col-span-2"
      >
        <ClinicTeam
          clinicId={clinicId}
          members={members}
          roles={roles.map((r) => ({ id: r.id, name: r.name }))}
          branches={branches.map((b) => ({ id: b.id, name: b.name }))}
        />
      </FigureGroup>
    </div>
  );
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
  const [{ clinics }, status, settings, aiProfile] = await Promise.all([
    getPlatformAiAgentsOverview(clinicId),
    getClinicAiStatus(clinicId),
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { debounceSeconds: true } }),
    getClinicAiProfile(clinicId),
  ]);
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
      <FigureGroup
        title="الموظفون الآليون"
        hint="لكل موظف اسم وشخصية ودوام وتعليماته الخاصة، ويمكن ربطه بأرقام واتساب أو بفروع. خارج الدوام — أو بلا موظفين — لا يردّ المساعد وتُحوَّل الرسالة لفريق العيادة."
        className="xl:col-span-3"
      >
        <AgentsManager
          clinicId={clinicId}
          agents={clinics[0]?.agents ?? []}
          numbers={clinics[0]?.numbers ?? []}
          branches={clinics[0]?.branches ?? []}
          branchRouting={clinics[0]?.branchRouting ?? false}
        />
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
      <FigureGroup
        title="تعليمات المساعد"
        hint="تعليمات خاصة بهذه العيادة يتبعها كل الموظفين الآليين فيها، وتُضاف بعد القواعد العامة للمنصة. لكل موظف شخصيته وتعليماته الخاصة التي تُضاف بعدها. لا تتجاوز قواعد الأمان والبيانات، ولا يراها مدير العيادة."
        className="xl:col-span-5"
      >
        <div className="max-w-3xl">
          <AiInstructionsForm clinicId={clinicId} initial={aiProfile} />
        </div>
      </FigureGroup>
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
