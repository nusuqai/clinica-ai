import "#server-only";
import { WhatsappProvider } from "@prisma/client";
import { getConnectionState } from "../../lib/evolution/client";
import { prisma } from "../../lib/prisma";
import { missing } from "../services/_result";
import { getClinicUnitPrices } from "../services/aiCredit";
import { listBranches } from "../services/branches";
import { listCampaignContacts } from "../services/campaigns/audience";
import {
  getCampaignDetail,
  lastCampaignSettings,
  listCampaigns,
} from "../services/campaigns/campaigns";
import { listOptOuts } from "../services/campaigns/optOut";

// The campaigns section of the dashboard. A campaign is the clinic's, not a branch's:
// whoever holds `campaigns` sees them all.

export const campaignsPage = (clinicId: string) => listCampaigns(clinicId);

/** What a new campaign is made from. */
export async function newCampaignPage(clinicId: string) {
  const [configs, contacts, branches, defaults, prices, credit] = await Promise.all([
    prisma.whatsappConfig.findMany({
      where: { clinicId, unlinkedAt: null },
      orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        provider: true,
        phone: true,
        isPrimary: true,
        evolutionInstanceName: true,
        branchId: true,
        branch: { select: { name: true } },
      },
    }),
    listCampaignContacts(clinicId),
    listBranches(clinicId, { activeOnly: true }),
    lastCampaignSettings(clinicId),
    getClinicUnitPrices(clinicId),
    prisma.clinicAiCredit.findUnique({ where: { clinicId }, select: { unitBalance: true } }),
  ]);
  const numbers = await Promise.all(
    configs.map(async ({ branch, evolutionInstanceName, ...number }) => ({
      ...number,
      branchName: branch?.name ?? null,
      /** Whether its phone is linked right now; null for the official number. */
      connected:
        number.provider === WhatsappProvider.EVOLUTION && evolutionInstanceName
          ? await isLinked(evolutionInstanceName)
          : null,
    }))
  );
  return {
    numbers,
    contacts,
    branches: branches.map((b) => ({ id: b.id, name: b.name })),
    defaults,
    unitPrice: prices.campaign.toNumber(),
    balance: credit?.unitBalance.toNumber() ?? 0,
  };
}

const isLinked = (instance: string) =>
  getConnectionState(instance).then(
    (state) => state === "open",
    () => false
  );

export async function campaignPage(clinicId: string, id: string) {
  const detail = await getCampaignDetail(clinicId, id);
  if (!detail) return missing("الحملة غير موجودة");
  // Where recipients of a stopped number can be moved to.
  const numbers = await prisma.whatsappConfig.findMany({
    where: { clinicId, provider: detail.provider, unlinkedAt: null },
    select: { id: true, phone: true, isPrimary: true, branch: { select: { name: true } } },
  });
  return {
    ok: true as const,
    data: {
      detail,
      numbers: numbers.map(({ branch, ...n }) => ({ ...n, branchName: branch?.name ?? null })),
    },
  };
}

export const optOutsPage = (clinicId: string, query?: string) => listOptOuts(clinicId, query);
