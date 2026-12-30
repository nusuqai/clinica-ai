import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/admin/page-header";
import type { optOutsPage } from "@clinica/core/server/screens/campaigns";
import { load } from "@/lib/api";
import OptOutList from "../_components/opt-out-list";

export default async function OptOutsPage() {
  await requirePermission("campaigns");
  const rows = await load<typeof optOutsPage>("campaigns/opt-outs");
  return (
    <div>
      <PageHeader
        title="قائمة الإيقاف"
        subtitle="من طلبوا عدم استلام رسائل الحملات. لا تُرسل لهم الحملات إلا إذا اخترت ذلك صراحةً."
      />
      <OptOutList initial={rows} />
    </div>
  );
}
