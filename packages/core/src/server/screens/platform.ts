import "#server-only";
import { AiUnitLedgerType, ClinicRequestStatus, Role } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { missing } from "../services/_result";
import { getPlatformAiAgentsOverview } from "../services/aiAgents";
import { DEFAULT_UNIT_PRICE } from "../services/aiCredit";
import { listBranches } from "../services/branches";
import { getClinicAiProfile } from "../services/clinicAiProfile";
import { countAnswersByQuestion, getClinicForm } from "../services/health-profile";
import { getPlatformKnowledgeOverview } from "../services/knowledgeOverview";
import { listRoles, listTeamMembers } from "../services/team";
import { getPlatformWhatsappOverview } from "../services/whatsappOverview";
import { aiSettingsPage } from "./admin";

// The platform console. A clinic's page loads one tab at a time.

/** The clinic's meter; without one yet, what it starts from. */
async function clinicCredit(clinicId: string) {
  const row = await prisma.clinicAiCredit.findUnique({ where: { clinicId } });
  return {
    unitBalance: row?.unitBalance.toNumber() ?? 0,
    lowUnitsThreshold: row?.lowUnitsThreshold ?? 50,
    aiEnabled: row?.aiEnabled ?? true,
    /** In units, for each billed action. */
    prices: {
      reply: row?.replyUnitPrice.toNumber() ?? DEFAULT_UNIT_PRICE,
      staffReply: row?.staffReplyUnitPrice.toNumber() ?? DEFAULT_UNIT_PRICE,
      campaign: row?.campaignUnitPrice.toNumber() ?? DEFAULT_UNIT_PRICE,
    },
  };
}

export async function platformShell() {
  const pendingRequests = await prisma.clinicRequest.count({
    where: { status: ClinicRequestStatus.PENDING },
  });
  return { pendingRequests };
}

/** The top of a clinic's page. */
export async function clinicHeader(clinicId: string) {
  const [clinic, { prices: _prices, ...credit }] = await Promise.all([
    prisma.clinic.findUnique({
      where: { id: clinicId },
      select: { id: true, name: true, slug: true, logoUrl: true, isActive: true, kind: true },
    }),
    clinicCredit(clinicId),
  ]);
  if (!clinic) return missing("العيادة غير موجودة");
  return { ok: true as const, data: { ...clinic, ...credit } };
}

export async function clinicInfoTab(clinicId: string) {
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
  if (!clinic) return missing("العيادة غير موجودة");
  const branchName = new Map(branches.map((b) => [b.id, b.name]));
  const members = team.map((m) => ({
    id: m.id,
    fullName: m.fullName,
    email: m.email,
    hasSignedIn: m.hasSignedIn,
    isAdmin: m.role === Role.ADMIN,
    roleName: m.clinicRoleName,
    /** Null: every branch. */
    branchNames:
      m.role === Role.ADMIN || m.allBranches
        ? null
        : m.branchIds.map((id) => branchName.get(id) ?? "فرع غير نشط"),
  }));
  return {
    ok: true as const,
    data: {
      clinic,
      members,
      roles: roles.map((r) => ({ id: r.id, name: r.name })),
      branches: branches.map((b) => ({ id: b.id, name: b.name })),
    },
  };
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
  const { agents = [], numbers = [], branches = [], branchRouting = false } = clinics[0] ?? {};
  return { agents, numbers, branches, branchRouting, settings, profile };
}

/** The meter, and the latest grants and corrections. What each reply used is in the AI tab. */
export async function clinicUnitsTab(clinicId: string) {
  const [credit, movements] = await Promise.all([
    clinicCredit(clinicId),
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
  return {
    ...credit,
    movements: movements.map((m) => ({
      ...m,
      amount: m.amount.toNumber(),
      balanceAfter: m.balanceAfter.toNumber(),
    })),
  };
}
