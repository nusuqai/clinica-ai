import { requirePermission } from "@/lib/auth";
import type { offersPage } from "@clinica/core/server/screens/admin";
import { load, withQuery } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import { FilterBar } from "@/components/ui/filter-bar";
import OffersManager from "./_components/offers-manager";

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminOffersPage({ searchParams }: PageProps) {
  const ctx = await requirePermission("offers");
  const { branch } = await searchParams;
  const { offers, categories, services, packages, branches, today } = await load<typeof offersPage>(
    withQuery("offers", { branch })
  );
  const filterBranches = branches.filter((b) => b.mine);
  const live = offers.filter((o) => o.status === "ACTIVE").length;

  return (
    <div>
      <PageHeader title="العروض" subtitle={`${offers.length} عرض · ${live} فعّال الآن`} />
      {/* Only worth a control when the clinic actually has several branches. */}
      {filterBranches.length > 1 && (
        <FilterBar
          fields={[
            {
              type: "select",
              param: "branch",
              allLabel: "كل الفروع",
              options: filterBranches.map((b) => ({ value: b.id, label: b.name })),
            },
          ]}
        />
      )}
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
