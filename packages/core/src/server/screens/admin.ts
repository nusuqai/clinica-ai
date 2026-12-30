import "#server-only";
import { ClinicKind, Role, type OperationStatus } from "@prisma/client";
import { can, type ClinicContext } from "../../lib/auth-context";
import { inBranchScope, narrowBranchScope, type BranchScope } from "../../lib/branch-scope";
import { inboxNumberScope, sendableNumberIds } from "../../lib/inbox-scope";
import { getWhatsappNumbers } from "../../lib/meta/whatsapp-config";
import { todayInZone } from "../../lib/offers";
import { OPEN_OPERATION_STATUSES } from "../../lib/operations";
import { prisma } from "../../lib/prisma";
import { getClinicWhatsappProviders } from "../../lib/whatsapp/transport";
import { missing } from "../services/_result";
import { aiAgentNames } from "../services/aiAgents";
import { getClinicAiStatus, getClinicUnitSummary } from "../services/aiCredit";
import { getClinicAiUsage } from "../services/aiReports";
import { listAttachmentsForAppointments } from "../services/attachments";
import { branchesInScope, listBranches } from "../services/branches";
import { getHomeBranch } from "../services/campaigns/audience";
import * as Catalog from "../services/catalog";
import { countActiveDoctors } from "../services/clinic-kind";
import { getClinicInfo } from "../services/clinicInfo";
import * as Doctors from "../services/doctors";
import { getExportOptions, getReportScheduleView } from "../services/exports/settings";
import { getPatientHealthProfile, listAnswerRevisions } from "../services/health-profile";
import * as Inbox from "../services/inbox";
import * as Messages from "../services/messages";
import { listOfferTargetOptions, listOffers } from "../services/offers";
import * as Operations from "../services/operations";
import { listPackages, listPatientPackages } from "../services/packages";
import * as Reports from "../services/reports";
import { listSpecialties, listSpecialtyOptions } from "../services/specialties";
import { assistantOpenFor } from "../services/staff/access";
import { getAssistantChatMessages, listAssistantChats } from "../services/staff/chats";
import { getAssistantAdminView } from "../services/staff/settings";
import { listPatients, listRoles, listTeamMembers } from "../services/team";
import { listPatientRecords, listRecordableVisits } from "../services/treatments";
import { getClinicUser } from "../services/users";
import { branchesWithHours, clinicTimezone, namesById } from "./shared";

// The clinic dashboard, one function per page. The route checks the page's permission; what
// more a permission opens inside a page, and the cut to a member's branches, is here.
// `branchId` is the page's own branch filter: it narrows what the member sees, never
// widens it.

// ─── Around every page ───────────────────────────────────────────────────────

/** The menu's counters. Each only for a member who may open what it counts. */
export async function adminShell(ctx: ClinicContext) {
  const { clinic, user } = ctx;
  const scope = can(ctx, "messages") ? await inboxNumberScope(ctx) : null;
  const [assistantOpen, escalated, needsMe, units] = await Promise.all([
    !ctx.viaPlatformAdmin && assistantOpenFor(clinic.id, user.id),
    can(ctx, "messages") ? Messages.getUnresolvedEscalationConversationIds(clinic.id, scope) : [],
    can(ctx, "messages") ? Messages.countNeedsMe(clinic.id, user.id, scope) : 0,
    can(ctx, "agent") ? getClinicUnitSummary(clinic.id) : null,
  ]);
  return { assistantOpen, escalated, needsMe, units };
}

// ─── Reports ─────────────────────────────────────────────────────────────────

/** Members and conversations have no branch, so `clinicWide` is null when the numbers are
 *  of some branches only: the totals would tell about the others. */
async function stats(clinicId: string, scope: BranchScope) {
  const { totalUsers, totalPatients, totalConversations, ...rest } =
    await Reports.getDashboardStats(clinicId, scope);
  const clinicWide = { totalUsers, totalPatients, totalConversations };
  return { ...rest, clinicWide: scope === null ? clinicWide : null };
}

/** The branches a member can filter a page by. */
async function filterBranches({ clinic, branchIds }: ClinicContext) {
  return branchesInScope(await listBranches(clinic.id), branchIds).map((b) => ({
    id: b.id,
    name: b.name,
  }));
}

export async function dashboardPage(ctx: ClinicContext, branchId?: string) {
  const { clinic, branchIds } = ctx;
  const scope = narrowBranchScope(branchIds, branchId);
  const [numbers, activity, units, branches] = await Promise.all([
    stats(clinic.id, scope),
    Reports.getRecentActivity(clinic.id, 8, {
      branchScope: scope,
      // Messages have no branch, so none under a branch filter. (`narrowBranchScope`
      // hands back the same scope when nothing was picked.)
      includeMessages: scope === branchIds && (branchIds === null || can(ctx, "messages")),
    }),
    can(ctx, "agent") ? getClinicUnitSummary(clinic.id) : null,
    filterBranches(ctx),
  ]);
  return { stats: numbers, activity, units, branches };
}

export async function reportsPage(ctx: ClinicContext, branchId?: string) {
  const { clinic, branchIds } = ctx;
  const scope = narrowBranchScope(branchIds, branchId);
  const [numbers, doctorLoad, ai, catalog, branches] = await Promise.all([
    stats(clinic.id, scope),
    Reports.getDoctorLoad(clinic.id, scope),
    scope === null ? getClinicAiUsage(clinic.id) : null,
    Reports.getCatalogReport(clinic.id, scope),
    filterBranches(ctx),
  ]);
  return { stats: numbers, doctorLoad, ai, catalog, branches };
}

/** The daily report's settings are for admins only. */
export async function exportPage({ clinic, branchIds, role }: ClinicContext) {
  const [options, timeZone, schedule] = await Promise.all([
    getExportOptions(clinic.id, branchIds),
    clinicTimezone(clinic.id),
    role === Role.ADMIN ? getReportScheduleView(clinic.id) : null,
  ]);
  return { options, timeZone, schedule };
}

// ─── The clinic ──────────────────────────────────────────────────────────────

export async function clinicInfoPage(clinicId: string) {
  const info = await getClinicInfo(clinicId);
  if (!info) return missing("العيادة غير موجودة");
  const data = {
    name: info.name,
    description: info.description,
    phones: info.phones.map((p) => ({
      type: p.type,
      number: p.number,
      label: p.label,
      isPrimary: p.isPrimary,
    })),
    socials: info.socials.map((s) => ({ platform: s.platform, url: s.url })),
  };
  return { ok: true as const, data };
}

export async function specialtiesPage(clinicId: string) {
  const specialties = await listSpecialties(clinicId);
  return specialties.map((s) => ({ id: s.id, name: s.name, doctorCount: s._count.doctors }));
}

/** `clinic` manages every branch; `branches` alone, the details of one's own. */
export async function branchesPage(ctx: ClinicContext) {
  const rows = await listBranches(ctx.clinic.id);
  return branchesInScope(rows, can(ctx, "clinic") ? null : ctx.branchIds).map((b) => ({
    id: b.id,
    name: b.name,
    isMain: b.isMain,
    isActive: b.isActive,
    address: b.address,
    mapsUrl: b.mapsUrl,
    latitude: b.latitude != null ? Number(b.latitude) : null,
    longitude: b.longitude != null ? Number(b.longitude) : null,
    hasParking: b.hasParking,
    parkingInfo: b.parkingInfo,
    nearestLandmark: b.nearestLandmark,
    directions: b.directions,
    doctorCount: b._count.doctors,
    phones: b.phones.map((p) => ({
      type: p.type,
      number: p.number,
      label: p.label,
      isPrimary: p.isPrimary,
    })),
    hours: b.hours.map((h) => ({
      dayOfWeek: h.dayOfWeek,
      isClosed: h.isClosed,
      openTime: h.openTime,
      closeTime: h.closeTime,
    })),
  }));
}

export async function teamPage(clinicId: string) {
  const [members, roles, branches] = await Promise.all([
    listTeamMembers(clinicId),
    listRoles(clinicId),
    listBranches(clinicId),
  ]);
  return { members, roles, branches: branches.map((b) => ({ id: b.id, name: b.name })) };
}

export async function assistantPage(clinicId: string) {
  const [view, providers] = await Promise.all([
    getAssistantAdminView(clinicId),
    getClinicWhatsappProviders(clinicId),
  ]);
  return { view, hasOfficialNumber: providers.includes("META_CLOUD") };
}

/** The team's chats with their assistant, `openId` open. An id that isn't one opens none. */
export async function assistantChatsPage(clinicId: string, openId?: string) {
  const [list, page] = await Promise.all([
    listAssistantChats(clinicId),
    openId ? getAssistantChatMessages(clinicId, openId) : null,
  ]);
  return { ...list, open: openId && page ? { id: openId, ...page } : null };
}

// ─── The AI agent ────────────────────────────────────────────────────────────

export async function aiSettingsPage(clinicId: string) {
  const [status, settings] = await Promise.all([
    getClinicAiStatus(clinicId),
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { debounceSeconds: true } }),
  ]);
  return { ...status, debounceSeconds: settings?.debounceSeconds ?? 15 };
}

// ─── WhatsApp ────────────────────────────────────────────────────────────────

/** A member limited to some branches: those branches' numbers only. */
export async function whatsappNumbersPage({ clinic, branchIds }: ClinicContext) {
  const [numbers, branches] = await Promise.all([
    getWhatsappNumbers(clinic.id),
    prisma.branch.findMany({
      where: { clinicId: clinic.id, ...(branchIds && { id: { in: [...branchIds] } }) },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  return {
    numbers: numbers
      .filter((n) => !branchIds || (n.branchId && branchIds.includes(n.branchId)))
      // The webhook's secrets are for the platform team, who set up the Meta side.
      .map(({ webhookToken: _webhook, verifyToken: _verify, ...number }) => number),
    branches,
  };
}

/** What sends the automatic messages: the clinic's own text goes from any WhatsApp Web
 *  number; an official number alone sends approved templates. Null without a number. */
export async function automationPage(clinicId: string) {
  const providers = await getClinicWhatsappProviders(clinicId);
  const provider = (["EVOLUTION", "META_CLOUD"] as const).find((p) => providers.includes(p));
  return { provider: provider ?? null };
}

/** The inbox, with one conversation open. */
export async function inboxPage(
  ctx: ClinicContext,
  filters: Messages.ConversationFilters,
  openId?: string
) {
  const { clinic, user } = ctx;
  const scope = await inboxNumberScope(ctx);
  const [conversations, open, team, agentNames, labels, teammates, numbers, sendable, branches] =
    await Promise.all([
      Messages.getConversations(clinic.id, filters, user.id, scope),
      openId ? Messages.getConversationDetail(openId, clinic.id, user.id, scope) : null,
      listTeamMembers(clinic.id),
      aiAgentNames(clinic.id),
      Inbox.listMyLabels(clinic.id, user.id),
      Inbox.listInboxTeammates(clinic.id),
      getWhatsappNumbers(clinic.id),
      // The picker serves whichever chat is open; each send checks its own.
      sendableNumberIds(scope, null),
      filterBranches(ctx),
    ]);
  // Read only once the conversation is known to be one this member may see.
  const [thread, notes] = open
    ? await Promise.all([
        Messages.getMessagePage(open.id, user.id, scope),
        Inbox.listInternalNotes(open.id),
      ])
    : [{ messages: [], hasOlder: false }, []];
  return {
    conversations,
    open,
    /** The newest page of the open thread; `hasOlder`: there is more before it. */
    messages: thread.messages,
    hasOlder: thread.hasOlder,
    notes,
    /** A colleague's reply arriving live only carries their id. */
    staffNames: Object.fromEntries(team.map((m) => [m.id, m.fullName])),
    agentNames,
    labels,
    teammates,
    branches,
    numbers: numbers
      .filter((n) => !sendable || sendable.includes(n.id))
      .map((n) => ({
        id: n.id,
        provider: n.provider,
        isPrimary: n.isPrimary,
        unlinked: n.unlinkedAt !== null,
        // The owner first: which branch it came through is what people look for.
        label: [
          n.branchName ?? "العيادة",
          n.provider === "META_CLOUD" ? "الرسمي" : null,
          n.phone ? `+${n.phone}` : n.provider === "EVOLUTION" ? "واتساب ويب" : null,
          n.unlinkedAt ? "رقم مفصول" : null,
        ]
          .filter(Boolean)
          .join(" · "),
      })),
  };
}

// ─── Doctors and appointments ────────────────────────────────────────────────

/** What the appointments board filters by and books with. */
export async function appointmentOptions({ clinic, branchIds }: ClinicContext) {
  const [doctors, branches] = await Promise.all([
    Doctors.listDoctors(clinic.id, branchIds),
    listBranches(clinic.id),
  ]);
  return {
    doctors: doctors.map((d) => ({
      id: d.id,
      name: d.profile.fullName,
      specialty: d.specialty,
      isActive: d.isActive,
    })),
    branches: branchesInScope(branches, branchIds).map((b) => ({ id: b.id, name: b.name })),
  };
}

/** What the doctors page filters by and adds one with. */
export async function doctorOptions({ clinic, branchIds }: ClinicContext) {
  const [branches, specialties, activeDoctors] = await Promise.all([
    branchesWithHours(clinic.id, branchIds),
    listSpecialtyOptions(clinic.id),
    countActiveDoctors(clinic.id),
  ]);
  // A solo-doctor clinic has exactly one active doctor.
  const canAdd = clinic.kind !== ClinicKind.SOLO_DOCTOR || activeDoctors === 0;
  return { branches, specialties, canAdd };
}

export async function doctorPage({ clinic, branchIds }: ClinicContext, doctorId: string) {
  const [doctor, branches, specialties] = await Promise.all([
    Doctors.getDoctor(doctorId, clinic.id, branchIds),
    branchesWithHours(clinic.id, branchIds),
    listSpecialtyOptions(clinic.id),
  ]);
  if (!doctor) return missing("الطبيب غير موجود");
  return { ok: true as const, data: { doctor, branches, specialties } };
}

export async function doctorServicesTab({ clinic, branchIds }: ClinicContext, doctorId: string) {
  const [categories, services, assigned] = await Promise.all([
    Catalog.listCategories(clinic.id),
    Catalog.listServices(clinic.id, branchIds),
    Catalog.listDoctorServices(doctorId),
  ]);
  return { categories, services, assigned };
}

export async function doctorRulesTab({ clinic, branchIds }: ClinicContext, doctorId: string) {
  const [rules, services] = await Promise.all([
    Doctors.listDoctorRules(doctorId, clinic.id, branchIds),
    Catalog.listDoctorServiceOptions(doctorId),
  ]);
  return { rules, services };
}

export function doctorDaysTab({ branchIds }: ClinicContext, doctorId: string) {
  return Doctors.getDoctorScheduleDays(doctorId, 30, branchIds);
}

// ─── Patients ────────────────────────────────────────────────────────────────

/** The clinic's patients; of one branch, those whose home it is or who visited it. */
export async function patientsPage(ctx: ClinicContext, branchId?: string) {
  const [patients, branches] = await Promise.all([
    listPatients(ctx.clinic.id, {
      branchId: branchId && inBranchScope(ctx.branchIds, branchId) ? branchId : undefined,
    }),
    filterBranches(ctx),
  ]);
  return { patients, branches };
}

/** A patient's page. Each part only with the permission it needs, null without it. A team
 *  member isn't found: `patients` must not open a colleague's account. */
export async function patientPage(ctx: ClinicContext, patientId: string) {
  const { clinic } = ctx;
  const patient = await getClinicUser(patientId, clinic.id);
  if (patient?.role !== Role.PATIENT) return missing("المريض غير موجود");
  const [medical, packages, operations, homeBranch, branches] = await Promise.all([
    can(ctx, "medical_records") ? patientMedical(clinic.id, patientId) : null,
    can(ctx, "patient_packages") ? patientPackages(ctx, patientId) : null,
    can(ctx, "operations") ? patientOperations(ctx, patientId) : null,
    getHomeBranch(clinic.id, patientId),
    listBranches(clinic.id, { activeOnly: true }),
  ]);
  /** Which branch's number sends this patient campaigns, and what it can be set to. */
  const home = { ...homeBranch, branches: branches.map((b) => ({ id: b.id, name: b.name })) };
  return { ok: true as const, data: { patient, medical, packages, operations, home } };
}

async function patientMedical(clinicId: string, patientId: string) {
  const [records, recordableVisits, health, healthRevisions] = await Promise.all([
    listPatientRecords({ clinicId, patientId }),
    listRecordableVisits(clinicId, patientId),
    getPatientHealthProfile(clinicId, patientId),
    listAnswerRevisions(clinicId, patientId),
  ]);
  const visits = records.flatMap((r) => (r.appointmentId ? [r.appointmentId] : []));
  const attachments = await listAttachmentsForAppointments(visits, clinicId);
  return { records, recordableVisits, health, healthRevisions, attachments };
}

async function patientPackages({ clinic, branchIds }: ClinicContext, patientId: string) {
  const [owned, onSale, branches, categories, services] = await Promise.all([
    listPatientPackages(clinic.id, patientId, branchIds),
    listPackages(clinic.id, branchIds),
    listBranches(clinic.id, { activeOnly: true }),
    Catalog.listCategories(clinic.id),
    Catalog.listServices(clinic.id, null),
  ]);
  return {
    owned,
    sellable: onSale
      .filter((p) => p.isActive)
      .map((p) => ({
        id: p.id,
        name: p.name,
        allBranches: p.allBranches,
        branchIds: p.branches.map((b) => b.branchId),
      })),
    branches: branchesInScope(branches, branchIds).map((b) => ({ id: b.id, name: b.name })),
    names: { categories: namesById(categories), services: namesById(services) },
  };
}

async function patientOperations({ clinic, branchIds }: ClinicContext, patientId: string) {
  const [{ items }, options] = await Promise.all([
    Operations.listOperations(clinic.id, branchIds, { patientId }),
    Operations.operationFormOptions(clinic.id, branchIds),
  ]);
  return { items, options };
}

// ─── Operations ──────────────────────────────────────────────────────────────

export type OperationsTab = "open" | "all" | OperationStatus;

export async function operationsPage(
  ctx: ClinicContext,
  tab: OperationsTab,
  query?: string,
  branchId?: string
) {
  const { clinic, branchIds } = ctx;
  const scope = narrowBranchScope(branchIds, branchId);
  const statuses = tab === "open" ? OPEN_OPERATION_STATUSES : tab === "all" ? undefined : [tab];
  const [{ items, total }, counts, options, branches] = await Promise.all([
    Operations.listOperations(clinic.id, scope, { statuses, query }),
    Operations.countOperationsByStatus(clinic.id, scope),
    Operations.operationFormOptions(clinic.id, branchIds),
    filterBranches(ctx),
  ]);
  return { items, total, counts, options, branches };
}

export async function operationPage({ clinic, branchIds }: ClinicContext, id: string) {
  const [operation, options, timeZone] = await Promise.all([
    Operations.getOperation(clinic.id, branchIds, id),
    Operations.operationFormOptions(clinic.id, branchIds),
    clinicTimezone(clinic.id),
  ]);
  if (!operation) return missing("العملية غير موجودة");
  const { scheduledDate, startTime } = operation;
  const when = scheduledDate
    ? Operations.whenLabel(new Date(`${scheduledDate}T00:00:00Z`), startTime)
    : null;
  return { ok: true as const, data: { operation, when, options, timeZone } };
}

// ─── Services, packages and offers ───────────────────────────────────────────

async function catalogBranches(clinicId: string, scope: ClinicContext["branchIds"]) {
  return branchesInScope(await listBranches(clinicId), scope).map((b) => ({
    id: b.id,
    name: b.name,
    isActive: b.isActive,
  }));
}

export async function servicesPage({ clinic, branchIds }: ClinicContext, branchId?: string) {
  const [categories, services, branches, practitioners] = await Promise.all([
    Catalog.listCategories(clinic.id),
    Catalog.listServices(clinic.id, branchIds, { branchId }),
    catalogBranches(clinic.id, branchIds),
    Catalog.listPractitionerOptions(clinic.id, branchIds),
  ]);
  return { categories, services, branches, practitioners };
}

export async function packagesPage({ clinic, branchIds }: ClinicContext, branchId?: string) {
  const [packages, categories, services, branches] = await Promise.all([
    listPackages(clinic.id, branchIds, { branchId }),
    Catalog.listCategories(clinic.id),
    // The form's service picker: not narrowed.
    Catalog.listServices(clinic.id, branchIds),
    catalogBranches(clinic.id, branchIds),
  ]);
  return {
    packages,
    categories,
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      categoryId: s.categoryId,
      isActive: s.isActive,
      unitLabel: s.unitLabel,
    })),
    branches,
  };
}

export async function offersPage({ clinic, branchIds }: ClinicContext, branchId?: string) {
  const [offers, categories, targets, branches, timeZone] = await Promise.all([
    listOffers(clinic.id, branchIds, { branchId }),
    Catalog.listCategories(clinic.id),
    listOfferTargetOptions(clinic.id, branchIds),
    // All of them: an offer may also run in branches this member doesn't cover.
    catalogBranches(clinic.id, null),
    clinicTimezone(clinic.id),
  ]);
  return {
    offers,
    categories,
    services: targets.services,
    packages: targets.packages,
    branches: branches.map((b) => ({ ...b, mine: branchesInScope([b], branchIds).length > 0 })),
    today: todayInZone(timeZone),
  };
}
