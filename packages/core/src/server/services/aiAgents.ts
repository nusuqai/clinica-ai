import "#server-only";
import { Prisma, DayOfWeek, AiAgentScope, AiAgentBranchAccess } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import {
  clinicClock,
  findShiftOverlap,
  isOnShift,
  isValidShiftTime,
  type AgentShift,
} from "../../lib/ai-agent-shifts";
import type { AgentInstructions, AgentPersona } from "../../agent/types";
import { err, missing, ok, type Refused, type Result } from "./_result";

// A clinic's AI employees: named assistants with a persona, their own
// instructions and working hours. They are set up by the platform team
// (the platform console) — the persona and instructions are
// prompt text, so like the knowledge base they are authored by the people who
// tune the agent, not by the clinic.
//
// WHO ANSWERS A MESSAGE (server/services/agentRouting.ts):
//   • Each agent has a scope — CLINIC (general), NUMBERS (its linked WhatsApp
//     numbers), RECEPTION or BRANCHES (branch routing). A message picks a POOL
//     of agents from its number and the chat's routing state; within a pool,
//     active agents can never have overlapping hours (enforced on save), so at
//     most one is on shift — that one answers.
//   • The on-shift agent has reached a usage cap (rolling 24h, see
//     agentCapReached) → silent + escalated.
//   • Nobody of the pool on shift → silent, and an escalation is raised so the
//     human staff answer (see generateAgentReply). An empty pool is the same.

export const MAX_AI_AGENTS = 20;
const MAX_UNIT_CAP = 100_000;
const MAX_INSTRUCTION_LENGTH = 20_000;
// Usage caps are counted over a rolling window, not a calendar day: a night
// shift crossing midnight would otherwise get a fresh allowance mid-shift.
const CAP_WINDOW_MS = 24 * 60 * 60 * 1000;

const DAY_LABEL: Record<DayOfWeek, string> = {
  [DayOfWeek.SAT]: "السبت",
  [DayOfWeek.SUN]: "الأحد",
  [DayOfWeek.MON]: "الإثنين",
  [DayOfWeek.TUE]: "الثلاثاء",
  [DayOfWeek.WED]: "الأربعاء",
  [DayOfWeek.THU]: "الخميس",
  [DayOfWeek.FRI]: "الجمعة",
};

const INSTRUCTION_KEYS = ["about", "rules", "restrictions", "workflow", "specialCases"] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AiAgentView {
  id: string;
  name: string;
  jobTitle: string | null;
  persona: string;
  isActive: boolean;
  alwaysOn: boolean;
  hours: AgentShift[];
  /** Units (replies) allowed per rolling 24h; null = unlimited. */
  dailyUnitCap: number | null;
  /** Same, for a single conversation; null = unlimited. */
  dailyUnitCapPerConversation: number | null;
  scope: AiAgentScope;
  branchAccess: AiAgentBranchAccess;
  instructions: AgentInstructions;
  /** A NUMBERS agent's numbers / a BRANCHES agent's branches (ids). */
  numberIds: string[];
  branchIds: string[];
  /** On shift at the moment the list was loaded (clinic clock). */
  onShiftNow: boolean;
  /** Units this agent spent in the last 24h (what the cap is measured against). */
  unitsLast24h: number;
  /** Units this agent spent in the last 30 days. */
  unitsLast30d: number;
}

export interface AiAgentInput {
  name: string;
  jobTitle?: string | null;
  persona?: string | null;
  isActive: boolean;
  alwaysOn: boolean;
  hours: readonly { dayOfWeek: string; startTime: string; endTime: string }[];
  /** null / undefined = unlimited. */
  dailyUnitCap?: number | null;
  dailyUnitCapPerConversation?: number | null;
  scope: string;
  branchAccess: string;
  instructions: Partial<AgentInstructions>;
  numberIds?: readonly string[];
  branchIds?: readonly string[];
}

/** A number or branch the agent form can link to. */
export interface AgentLinkOption {
  id: string;
  label: string;
  /** Numbers: the branch it belongs to (null = clinic-level). */
  branchName?: string | null;
}

export interface PlatformClinicAgents {
  clinicId: string;
  name: string;
  slug: string;
  branchRouting: boolean;
  agents: AiAgentView[];
  numbers: AgentLinkOption[];
  branches: AgentLinkOption[];
}

export interface PlatformAiAgentsOverview {
  clinics: PlatformClinicAgents[];
  totalAgents: number;
  clinicsWithNoAgents: number;
}

// ─── Read ─────────────────────────────────────────────────────────────────────

const HOURS_SELECT = { dayOfWeek: true, startTime: true, endTime: true } as const;

function instructionsOf(a: AgentInstructions): AgentInstructions {
  return {
    about: a.about,
    rules: a.rules,
    restrictions: a.restrictions,
    workflow: a.workflow,
    specialCases: a.specialCases,
  };
}

/** Every active clinic's AI employees in one query, or just `clinicId`'s (active
 *  or not) for its detail page on the platform console. */
export async function getPlatformAiAgentsOverview(
  clinicId?: string
): Promise<PlatformAiAgentsOverview> {
  const now = new Date();
  const clinics = await prisma.clinic.findMany({
    where: clinicId ? { id: clinicId } : { isActive: true },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      timezone: true,
      branchRouting: true,
      aiAgents: {
        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
        include: {
          hours: { select: HOURS_SELECT },
          numbers: { select: { whatsappConfigId: true } },
          branches: { select: { branchId: true } },
        },
      },
      // What an agent can be linked to (the detail page's form).
      whatsappConfigs: {
        where: { unlinkedAt: null },
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        select: {
          id: true,
          phone: true,
          provider: true,
          isPrimary: true,
          branch: { select: { name: true } },
        },
      },
      branches: {
        where: { isActive: true },
        orderBy: [{ isMain: "desc" }, { name: "asc" }],
        select: { id: true, name: true },
      },
    },
  });

  const agentIds = clinics.flatMap((c) => c.aiAgents.map((a) => a.id));
  const [last24h, last30d] = await Promise.all([
    unitsByAgent(agentIds, new Date(now.getTime() - CAP_WINDOW_MS)),
    unitsByAgent(agentIds, new Date(now.getTime() - 30 * CAP_WINDOW_MS)),
  ]);

  const rows = clinics.map((c) => {
    const clock = clinicClock(c.timezone, now);
    return {
      clinicId: c.id,
      name: c.name,
      slug: c.slug,
      branchRouting: c.branchRouting,
      numbers: c.whatsappConfigs.map((n) => ({
        id: n.id,
        label: n.phone
          ? `+${n.phone}`
          : n.provider === "META_CLOUD"
            ? "الرقم الرسمي"
            : "رقم غير مربوط",
        branchName: n.branch?.name ?? null,
      })),
      branches: c.branches.map((b) => ({ id: b.id, label: b.name })),
      agents: c.aiAgents.map((a) => ({
        id: a.id,
        name: a.name,
        jobTitle: a.jobTitle,
        persona: a.persona,
        isActive: a.isActive,
        alwaysOn: a.alwaysOn,
        hours: a.hours,
        dailyUnitCap: a.dailyUnitCap,
        dailyUnitCapPerConversation: a.dailyUnitCapPerConversation,
        scope: a.scope,
        branchAccess: a.branchAccess,
        instructions: instructionsOf(a),
        numberIds: a.numbers.map((n) => n.whatsappConfigId),
        branchIds: a.branches.map((b) => b.branchId),
        onShiftNow: a.isActive && (a.alwaysOn || isOnShift(a.hours, clock)),
        unitsLast24h: last24h.get(a.id) ?? 0,
        unitsLast30d: last30d.get(a.id) ?? 0,
      })),
    };
  });
  return {
    clinics: rows,
    totalAgents: rows.reduce((n, c) => n + c.agents.length, 0),
    clinicsWithNoAgents: rows.filter((c) => c.agents.length === 0).length,
  };
}

/** Units each agent spent since `since`. */
async function unitsByAgent(agentIds: string[], since: Date): Promise<Map<string, number>> {
  if (agentIds.length === 0) return new Map();
  const rows = await prisma.aiUsageLog.groupBy({
    by: ["aiAgentId"],
    where: { aiAgentId: { in: agentIds }, createdAt: { gte: since } },
    _sum: { unitsCharged: true },
  });
  return new Map(rows.map((r) => [r.aiAgentId as string, r._sum.unitsCharged?.toNumber() ?? 0]));
}

/** id → name of every AI employee of the clinic (inbox attribution). */
export async function aiAgentNames(clinicId: string): Promise<Record<string, string>> {
  const agents = await prisma.aiAgent.findMany({
    where: { clinicId },
    select: { id: true, name: true },
  });
  return Object.fromEntries(agents.map((a) => [a.id, a.name]));
}

// ─── Write ────────────────────────────────────────────────────────────────────

interface CleanAgent {
  name: string;
  jobTitle: string | null;
  persona: string;
  isActive: boolean;
  alwaysOn: boolean;
  hours: AgentShift[];
  dailyUnitCap: number | null;
  dailyUnitCapPerConversation: number | null;
  scope: AiAgentScope;
  branchAccess: AiAgentBranchAccess;
  instructions: AgentInstructions;
  numberIds: string[];
  branchIds: string[];
}

/** A cap from the form: null/empty = unlimited, otherwise a whole number ≥ 1. */
function cleanCap(value: number | null | undefined): Result<number | null> {
  if (value === null || value === undefined) return ok(null);
  if (!Number.isInteger(value) || value < 1 || value > MAX_UNIT_CAP) {
    return err(`الحد اليومي يجب أن يكون رقماً صحيحاً بين 1 و ${MAX_UNIT_CAP}، أو «بلا حد»`);
  }
  return ok(value);
}

function uniqueIds(ids: readonly string[] | undefined): string[] {
  return [...new Set((ids ?? []).filter((id) => typeof id === "string" && id))];
}

function cleanAgentInput(input: AiAgentInput): Result<CleanAgent> {
  const name = input.name?.trim() ?? "";
  if (name.length < 2) return err("اسم الموظف مطلوب");
  if (name.length > 40) return err("اسم الموظف طويل جداً");
  const jobTitle = input.jobTitle?.trim() || null;
  if (jobTitle && jobTitle.length > 60) return err("المسمّى الوظيفي طويل جداً");
  const persona = input.persona?.trim() ?? "";

  if (!(input.scope in AiAgentScope)) return err("نوع الموظف غير صحيح");
  const scope = input.scope as AiAgentScope;
  if (!(input.branchAccess in AiAgentBranchAccess)) return err("صلاحية الفروع غير صحيحة");
  const branchAccess = input.branchAccess as AiAgentBranchAccess;

  const instructions = {} as AgentInstructions;
  for (const key of INSTRUCTION_KEYS) {
    const text = (input.instructions?.[key] ?? "").trim();
    if (text.length > MAX_INSTRUCTION_LENGTH) return err("تعليمات الموظف طويلة جداً");
    instructions[key] = text;
  }

  // Links belong to one scope only; the others are dropped.
  const numberIds = scope === AiAgentScope.NUMBERS ? uniqueIds(input.numberIds) : [];
  const branchIds = scope === AiAgentScope.BRANCHES ? uniqueIds(input.branchIds) : [];
  if (scope === AiAgentScope.NUMBERS && numberIds.length === 0) {
    return err("اختر رقم واتساب واحداً على الأقل لهذا الموظف");
  }
  if (scope === AiAgentScope.BRANCHES && branchIds.length === 0) {
    return err("اختر فرعاً واحداً على الأقل لهذا الموظف");
  }

  const hours: AgentShift[] = [];
  const seen = new Set<string>();
  for (const h of Array.isArray(input.hours) ? input.hours : []) {
    if (!(h.dayOfWeek in DayOfWeek) || seen.has(h.dayOfWeek)) continue;
    if (!isValidShiftTime(h.startTime) || !isValidShiftTime(h.endTime)) {
      return err("أوقات الدوام غير صحيحة");
    }
    seen.add(h.dayOfWeek);
    hours.push({
      dayOfWeek: h.dayOfWeek as DayOfWeek,
      startTime: h.startTime,
      endTime: h.endTime,
    });
  }
  const alwaysOn = Boolean(input.alwaysOn);
  if (!alwaysOn && hours.length === 0) {
    return err("حدّد يوم دوام واحداً على الأقل أو اختر «على مدار الساعة»");
  }
  // An overnight shift must not run into the same agent's next-day shift.
  if (!alwaysOn) {
    for (let i = 0; i < hours.length; i++) {
      for (let j = i + 1; j < hours.length; j++) {
        const day = findShiftOverlap(
          { alwaysOn: false, hours: [hours[i]] },
          { alwaysOn: false, hours: [hours[j]] }
        );
        if (day) return err(`دوام الموظف يتداخل مع نفسه يوم ${DAY_LABEL[day]}`);
      }
    }
  }

  const dailyUnitCap = cleanCap(input.dailyUnitCap);
  if (!dailyUnitCap.ok) return dailyUnitCap;
  const perConversation = cleanCap(input.dailyUnitCapPerConversation);
  if (!perConversation.ok) return perConversation;
  if (
    dailyUnitCap.data !== null &&
    perConversation.data !== null &&
    perConversation.data > dailyUnitCap.data
  ) {
    return err("حد العميل الواحد لا يمكن أن يتجاوز الحد اليومي للموظف");
  }

  return ok({
    name,
    jobTitle,
    persona,
    isActive: Boolean(input.isActive),
    alwaysOn,
    hours,
    dailyUnitCap: dailyUnitCap.data,
    dailyUnitCapPerConversation: perConversation.data,
    scope,
    branchAccess,
    instructions,
    numberIds,
    branchIds,
  });
}

/** The linked numbers and branches must be this clinic's. */
async function checkLinks(
  tx: Prisma.TransactionClient,
  clinicId: string,
  agent: CleanAgent
): Promise<Result> {
  if (agent.numberIds.length) {
    const n = await tx.whatsappConfig.count({
      where: { clinicId, id: { in: agent.numberIds } },
    });
    if (n !== agent.numberIds.length) return err("رقم واتساب غير موجود في هذه العيادة");
  }
  if (agent.branchIds.length) {
    const n = await tx.branch.count({ where: { clinicId, id: { in: agent.branchIds } } });
    if (n !== agent.branchIds.length) return err("فرع غير موجود في هذه العيادة");
  }
  return ok(undefined);
}

/** The active agents that compete with `agent` for the same messages: same
 *  scope, and for linked scopes sharing at least one number / branch. */
function samePoolWhere(clinicId: string, agent: CleanAgent): Prisma.AiAgentWhereInput {
  const where: Prisma.AiAgentWhereInput = { clinicId, isActive: true, scope: agent.scope };
  if (agent.scope === AiAgentScope.NUMBERS) {
    where.numbers = { some: { whatsappConfigId: { in: agent.numberIds } } };
  }
  if (agent.scope === AiAgentScope.BRANCHES) {
    where.branches = { some: { branchId: { in: agent.branchIds } } };
  }
  return where;
}

/**
 * Rejects hours that overlap another ACTIVE agent of the same pool — the rule
 * that guarantees a single agent on shift for any message. Agents of different
 * pools (another number, another branch, the general agents) may overlap. An
 * inactive agent is never on shift, so it is checked only when (re)activated.
 */
async function checkNoOverlap(
  tx: Prisma.TransactionClient,
  clinicId: string,
  agent: CleanAgent,
  exceptId: string | null
): Promise<Result> {
  if (!agent.isActive) return ok(undefined);
  const others = await tx.aiAgent.findMany({
    where: { ...samePoolWhere(clinicId, agent), ...(exceptId ? { id: { not: exceptId } } : {}) },
    select: { name: true, alwaysOn: true, hours: { select: HOURS_SELECT } },
  });
  for (const other of others) {
    const day = findShiftOverlap(agent, other);
    if (day) {
      return err(
        `الدوام يتداخل مع دوام «${other.name}» يوم ${DAY_LABEL[day]} — لا يمكن أن يعمل موظفان آليان على نفس الرسائل في الوقت نفسه`
      );
    }
  }
  return ok(undefined);
}

function agentData(clinicId: string, agent: CleanAgent) {
  const { hours, instructions, numberIds, branchIds, ...rest } = agent;
  return {
    ...rest,
    ...instructions,
    hours: { create: hours.map((h) => ({ ...h, clinicId })) },
    numbers: { create: numberIds.map((whatsappConfigId) => ({ whatsappConfigId, clinicId })) },
    branches: { create: branchIds.map((branchId) => ({ branchId, clinicId })) },
  };
}

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

const DUPLICATE_NAME = "يوجد موظف آلي بهذا الاسم بالفعل";
const NOT_FOUND = "الموظف الآلي غير موجود";

export async function createAiAgent(
  clinicId: string,
  input: AiAgentInput
): Promise<Result<{ id: string }>> {
  const clean = cleanAgentInput(input);
  if (!clean.ok) return clean;
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.aiAgent.count({ where: { clinicId } });
      if (existing >= MAX_AI_AGENTS) {
        return err(`الحد الأقصى ${MAX_AI_AGENTS} موظفاً آلياً للعيادة`);
      }
      const links = await checkLinks(tx, clinicId, clean.data);
      if (!links.ok) return links;
      const overlap = await checkNoOverlap(tx, clinicId, clean.data, null);
      if (!overlap.ok) return overlap;
      const agent = await tx.aiAgent.create({
        data: { clinicId, ...agentData(clinicId, clean.data) },
        select: { id: true },
      });
      return ok(agent);
    });
  } catch (e) {
    if (isUniqueViolation(e)) return err(DUPLICATE_NAME);
    throw e;
  }
}

export async function updateAiAgent(
  clinicId: string,
  agentId: string,
  input: AiAgentInput
): Promise<Result | Refused> {
  const clean = cleanAgentInput(input);
  if (!clean.ok) return clean;
  try {
    return await prisma.$transaction(async (tx) => {
      const current = await tx.aiAgent.findFirst({
        where: { id: agentId, clinicId },
        select: { id: true },
      });
      if (!current) return missing(NOT_FOUND);
      const links = await checkLinks(tx, clinicId, clean.data);
      if (!links.ok) return links;
      const overlap = await checkNoOverlap(tx, clinicId, clean.data, agentId);
      if (!overlap.ok) return overlap;
      await Promise.all([
        tx.aiAgentHours.deleteMany({ where: { agentId } }),
        tx.aiAgentNumber.deleteMany({ where: { agentId } }),
        tx.aiAgentBranch.deleteMany({ where: { agentId } }),
      ]);
      await tx.aiAgent.update({ where: { id: agentId }, data: agentData(clinicId, clean.data) });
      return ok(undefined);
    });
  } catch (e) {
    if (isUniqueViolation(e)) return err(DUPLICATE_NAME);
    throw e;
  }
}

export async function deleteAiAgent(clinicId: string, agentId: string): Promise<Result | Refused> {
  // Messages keep their rows; the FK nulls their aiAgentId.
  const { count } = await prisma.aiAgent.deleteMany({ where: { id: agentId, clinicId } });
  return count > 0 ? ok(undefined) : missing(NOT_FOUND);
}

/** Turns branch routing on or off for the clinic (platform team). */
export async function setBranchRouting(clinicId: string, enabled: boolean): Promise<Result> {
  const { count } = await prisma.clinic.updateMany({
    where: { id: clinicId },
    data: { branchRouting: enabled },
  });
  return count === 0 ? err("العيادة غير موجودة") : ok(undefined);
}

// ─── Who is on shift ──────────────────────────────────────────────────────────

/** The on-shift agent's identity plus the usage caps to enforce before it runs. */
export interface OnDutyAgent extends AgentPersona {
  scope: AiAgentScope;
  branchAccess: AiAgentBranchAccess;
  dailyUnitCap: number | null;
  dailyUnitCapPerConversation: number | null;
}

/**
 * The agent of `pool` on shift right now; null when nobody is — outside every
 * agent's hours, or because the pool is empty. `pool` narrows the clinic's
 * agents (a scope, plus a number or branch link) — see agentRouting.
 */
export async function onDutyAgentIn(
  clinicId: string,
  pool: Prisma.AiAgentWhereInput,
  now: Date = new Date()
): Promise<OnDutyAgent | null> {
  const [clinic, agents] = await Promise.all([
    prisma.clinic.findUnique({ where: { id: clinicId }, select: { timezone: true } }),
    prisma.aiAgent.findMany({
      where: { ...pool, clinicId, isActive: true },
      // Hours never overlap within a pool, so the order only matters if that
      // rule is ever bypassed by hand — then the oldest agent wins.
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        jobTitle: true,
        persona: true,
        alwaysOn: true,
        scope: true,
        branchAccess: true,
        dailyUnitCap: true,
        dailyUnitCapPerConversation: true,
        about: true,
        rules: true,
        restrictions: true,
        workflow: true,
        specialCases: true,
        hours: { select: HOURS_SELECT },
      },
    }),
  ]);
  if (!clinic) return null;

  const clock = clinicClock(clinic.timezone, now);
  const onShift = agents.find((a) => a.alwaysOn || isOnShift(a.hours, clock));
  if (!onShift) return null;
  return {
    id: onShift.id,
    name: onShift.name,
    jobTitle: onShift.jobTitle,
    persona: onShift.persona,
    instructions: instructionsOf(onShift),
    scope: onShift.scope,
    branchAccess: onShift.branchAccess,
    dailyUnitCap: onShift.dailyUnitCap,
    dailyUnitCapPerConversation: onShift.dailyUnitCapPerConversation,
  };
}

// ─── Usage caps ───────────────────────────────────────────────────────────────

export type AgentCapReason = "agent_daily_cap_reached" | "conversation_daily_cap_reached";

/**
 * Whether this agent may NOT reply to this conversation right now because a
 * usage cap is spent — returns which one (also the escalation reason), or null
 * when it may reply. Both caps count units charged to the agent over the last
 * 24 hours; a null cap is unlimited and costs no query.
 *
 * Soft by a few units: this is checked before the reply is generated and the
 * unit is charged after, so conversations answered at the same moment can each
 * pass and overshoot the agent cap slightly. Accepted — an exact cap would need
 * a locked counter on the hot path.
 */
export async function agentCapReached(
  agent: OnDutyAgent,
  conversationId: string,
  now: Date = new Date()
): Promise<AgentCapReason | null> {
  const since = new Date(now.getTime() - CAP_WINDOW_MS);
  const spent = async (where: Prisma.AiUsageLogWhereInput) => {
    const { _sum } = await prisma.aiUsageLog.aggregate({
      where: { aiAgentId: agent.id, createdAt: { gte: since }, ...where },
      _sum: { unitsCharged: true },
    });
    return _sum.unitsCharged?.toNumber() ?? 0;
  };

  if (agent.dailyUnitCap !== null && (await spent({})) >= agent.dailyUnitCap) {
    return "agent_daily_cap_reached";
  }
  if (
    agent.dailyUnitCapPerConversation !== null &&
    (await spent({ session: { conversationId } })) >= agent.dailyUnitCapPerConversation
  ) {
    return "conversation_daily_cap_reached";
  }
  return null;
}
