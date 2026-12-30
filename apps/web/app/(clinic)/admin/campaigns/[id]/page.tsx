import { requirePermission } from "@/lib/auth";
import type { campaignPage } from "@clinica/core/server/screens/campaigns";
import { load, route } from "@/lib/api";
import CampaignDetailView from "../_components/campaign-detail";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("campaigns");
  const { detail, numbers } = await load<typeof campaignPage>(route`campaigns/${id}`);
  return <CampaignDetailView detail={detail} numbers={numbers} />;
}
