import "#server-only";
import { AiUnitLedgerType, ClinicRequestStatus, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { missing } from "../services/_result";
import { getPlatformAiAgentsOverview } from "../services/aiAgents";
import { getClinicAiProfile } from "../services/clinicAiProfile";
import { countAnswersByQuestion, getClinicForm } from "../services/health-profile";
import { getPlatformKnowledgeOverview } from "../services/knowledgeOverview";
import { listTeamMembers } from "../services/team";
import { getPlatformWhatsappOverview } from "../services/whatsappOverview";
import { aiSettingsPage } from "./admin";

// The platform console. A clinic's page loads one tab at a time.

/** What a clinic without a meter yet starts from. */
const NEW_CREDIT = { unitBalance: 0, lowUnitsThreshold: 50, aiEnabled: true };
const creditSelect = { unitBalance: true, lowUnitsThreshold: true, aiEnabled: true } as const;

export async function platformShell() {
  const pendingRequests = await prisma.clinicRequest.count({
    where: { status: ClinicRequestStatus.PENDING },
  });
  return { pendingRequests };
}

/** The top of a clinic's page. */
export async function clinicHeader(clinicId: string) {
  const clinic = await prisma.clinic.findUnique({
    where: { id: clinicId },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      isActive: true,
      kind: true,
      aiCredit: { select: creditSelect },
    },
  });
  if (!clinic) return missing("العيادة غير موجودة");
  const { aiCredit, ...details } = clinic;
  return { ok: true as const, data: { ...details, ...(aiCredit ?? NEW_CREDIT) } };
}

export async function clinicInfoTab(clinicId: string) {
  const [clinic, team] = await Promise.all([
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
  ]);
  if (!clinic) return missing("العيادة غير موجودة");
  const admins = team
    .filter((m) => m.role === Role.ADMIN)
    .map((m) => ({ id: m.id, fullName: m.fullName, email: m.email, hasSignedIn: m.hasSignedIn }));
  return { ok: true as const, data: { clinic, admins } };
}

export async function clinicKnowledgeTab(clinicId: string) {
  const { clinics } = await getPlatformKnowledgeOverview(clinicId);
  return clinics[0]?.docs ?? [];
}

export async function clinicHealthTab(clinicId: string) {
  const [sections, answerCounts] = await Promise.all([
    getClinicForm(clinicId, { includeArchived: true }),
    countAnswersByQuestion(clinicId),
  ]);
  return { sections, answerCounts };
}

export async function clinicWhatsappTab(clinicId: string) {
  const { clinics } = await getPlatformWhatsappOverview(clinicId);
  return { numbers: clinics[0]?.numbers ?? [], branches: clinics[0]?.branches ?? [] };
}

export async function clinicAgentsTab(clinicId: string) {
  const [{ clinics }, settings, profile] = await Promise.all([
    getPlatformAiAgentsOverview(clinicId),
    aiSettingsPage(clinicId),
    getClinicAiProfile(clinicId),
  ]);
  return { agents: clinics[0]?.agents ?? [], settings, profile };
}

/** The meter, and the latest grants and corrections. What each reply used is in the AI tab. */
export async function clinicUnitsTab(clinicId: string) {
  const [credit, movements] = await Promise.all([
    prisma.clinicAiCredit.findUnique({ where: { clinicId }, select: creditSelect }),
    prisma.aiUnitLedger.findMany({
      where: { clinicId, type: { not: AiUnitLedgerType.USAGE } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        amount: true,
        balanceAfter: true,
        note: true,
        createdAt: true,
      },
    }),
  ]);
  return { ...(credit ?? NEW_CREDIT), movements };
}
