import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCampaignDetail } from "@/server/services/campaigns/campaigns";
import CampaignDetailView from "../_components/campaign-detail";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requirePermission("campaigns");
  const detail = await getCampaignDetail(ctx.clinic.id, id);
  if (!detail) notFound();
  // Numbers paused recipients can be moved to (same provider).
  const numbers = await prisma.whatsappConfig.findMany({
    where: { clinicId: ctx.clinic.id, provider: detail.provider, unlinkedAt: null },
    select: { id: true, phone: true, isPrimary: true, branch: { select: { name: true } } },
  });
  return (
    <CampaignDetailView
      detail={detail}
      numbers={numbers.map((n) => ({
        id: n.id,
        phone: n.phone,
        isPrimary: n.isPrimary,
        branchName: n.branch?.name ?? null,
      }))}
    />
  );
}
