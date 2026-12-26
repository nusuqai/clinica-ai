import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/admin/page-header";
import { listCampaignContacts } from "@/server/services/campaigns/audience";
import { lastCampaignSettings } from "@/server/services/campaigns/campaigns";
import { getClinicUnitPrices } from "@/server/services/aiCredit";
import * as evolution from "@/lib/evolution/client";
import CampaignForm, { type FormNumber } from "../_components/campaign-form";

export default async function NewCampaignPage() {
  const ctx = await requirePermission("campaigns");
  const clinicId = ctx.clinic.id;

  const [configs, contacts, branches, settings, prices, credit] = await Promise.all([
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
    prisma.branch.findMany({
      where: { clinicId, isActive: true },
      orderBy: [{ isMain: "desc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    lastCampaignSettings(clinicId),
    getClinicUnitPrices(clinicId),
    prisma.clinicAiCredit.findUnique({ where: { clinicId }, select: { unitBalance: true } }),
  ]);

  // Evolution numbers: show whether the phone is linked right now.
  const numbers: FormNumber[] = await Promise.all(
    configs.map(async (c) => {
      let connected: boolean | null = null;
      if (c.provider === "EVOLUTION" && c.evolutionInstanceName) {
        connected = await evolution
          .getConnectionState(c.evolutionInstanceName)
          .then((s) => s === "open")
          .catch(() => false);
      }
      return {
        id: c.id,
        provider: c.provider,
        phone: c.phone,
        isPrimary: c.isPrimary,
        branchId: c.branchId,
        branchName: c.branch?.name ?? null,
        connected,
      };
    })
  );

  return (
    <div>
      <PageHeader
        title="حملة جديدة"
        subtitle="اختر الأرقام، ثم من يستلم من كل رقم، ثم الرسالة وحدود الإرسال"
      />
      <CampaignForm
        numbers={numbers}
        contacts={contacts}
        branches={branches}
        defaults={settings}
        unitPrice={prices.campaign.toNumber()}
        balance={credit?.unitBalance.toNumber() ?? 0}
      />
    </div>
  );
}
