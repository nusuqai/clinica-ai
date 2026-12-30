import { requirePermission } from "@/lib/auth";
import type { newCampaignPage } from "@clinica/core/server/screens/campaigns";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import CampaignForm from "../_components/campaign-form";

export default async function NewCampaignPage() {
  await requirePermission("campaigns");
  const form = await load<typeof newCampaignPage>("campaigns/new");

  return (
    <div>
      <PageHeader
        title="حملة جديدة"
        subtitle="اختر الأرقام، ثم من يستلم من كل رقم، ثم الرسالة وحدود الإرسال"
      />
      <CampaignForm {...form} />
    </div>
  );
}
