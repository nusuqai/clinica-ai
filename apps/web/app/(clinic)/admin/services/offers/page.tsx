import { requirePermission } from "@/lib/auth";
import type { offersPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import OffersManager from "./_components/offers-manager";

export default async function AdminOffersPage() {
  const ctx = await requirePermission("offers");
  const { offers, categories, services, packages, branches, today } =
    await load<typeof offersPage>("offers");
  const live = offers.filter((o) => o.status === "ACTIVE").length;

  return (
    <div>
      <PageHeader title="العروض" subtitle={`${offers.length} عرض · ${live} فعّال الآن`} />
      <OffersManager
        offers={offers}
        categories={categories}
        services={services}
        packages={packages}
        branches={branches}
        limited={ctx.branchIds !== null}
        today={today}
      />
    </div>
  );
}
