import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/admin/page-header";
import { listOptOuts } from "@/server/services/campaigns/optOut";
import OptOutList from "../_components/opt-out-list";

export default async function OptOutsPage() {
  const ctx = await requirePermission("campaigns");
  const rows = await listOptOuts(ctx.clinic.id);
  return (
    <div>
      <PageHeader
        title="قائمة الإيقاف"
        subtitle="من طلبوا عدم استلام رسائل الحملات. لا تُرسل لهم الحملات إلا إذا اخترت ذلك صراحةً."
      />
      <OptOutList initial={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))} />
    </div>
  );
}
