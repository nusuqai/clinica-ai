import { requirePermission } from "@/lib/auth";
import { branchesInScope, listBranches } from "@/server/services/branches";
import { listCategories, listServices } from "@/server/services/catalog";
import { listPackages } from "@/server/services/packages";
import PageHeader from "@/components/admin/page-header";
import { FilterBar } from "@/components/ui/filter-bar";
import PackagesManager from "./_components/packages-manager";

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminPackagesPage({ searchParams }: PageProps) {
  const ctx = await requirePermission("services");
  const { clinic } = ctx;
  const scope = ctx.branchIds;
  const { branch } = await searchParams;

  const [packages, categories, services, allBranches] = await Promise.all([
    // `?branch=` narrows to the packages sold at that branch (the form's
    // service picker below stays unfiltered).
    listPackages(clinic.id, scope, { branchId: branch }),
    listCategories(clinic.id),
    listServices(clinic.id, scope),
    listBranches(clinic.id),
  ]);
  const branches = branchesInScope(allBranches, scope).map((b) => ({
    id: b.id,
    name: b.name,
    isActive: b.isActive,
  }));

  return (
    <div>
      <PageHeader
        title="الباقات"
        subtitle="رصيد مدفوع مقدماً (نبضات، وحدات أو جلسات) يستهلكه المريض على زياراته"
      />
      {/* Only worth a control when the clinic actually has several branches. */}
      {branches.length > 1 && (
        <FilterBar
          fields={[
            {
              type: "select",
              param: "branch",
              allLabel: "كل الفروع",
              options: branches.map((b) => ({ value: b.id, label: b.name })),
            },
          ]}
        />
      )}
      <PackagesManager
        packages={packages}
        categories={categories}
        services={services.map((s) => ({
          id: s.id,
          name: s.name,
          categoryId: s.categoryId,
          isActive: s.isActive,
          unitLabel: s.unitLabel,
        }))}
        branches={branches}
        limited={scope !== null}
      />
    </div>
  );
}
