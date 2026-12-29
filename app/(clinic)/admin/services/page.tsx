import { redirect } from "next/navigation";
import { can, requirePermission } from "@/lib/auth";
import { branchesInScope, listBranches } from "@/server/services/branches";
import { listCategories, listPractitionerOptions, listServices } from "@/server/services/catalog";
import PageHeader from "@/components/admin/page-header";
import { FilterBar } from "@/components/ui/filter-bar";
import ServicesManager from "./_components/services-manager";

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminServicesPage({ searchParams }: PageProps) {
  const ctx = await requirePermission(["services", "offers"]);
  // Offers-only members land on their own tab.
  if (!can(ctx, "services")) redirect("/admin/services/offers");
  const { clinic } = ctx;
  const scope = ctx.branchIds;
  const { branch } = await searchParams;

  const [categories, services, allBranches, practitioners] = await Promise.all([
    listCategories(clinic.id),
    // `?branch=` narrows to the services offered at that branch.
    listServices(clinic.id, scope, { branchId: branch }),
    listBranches(clinic.id),
    listPractitionerOptions(clinic.id, scope),
  ]);
  const branches = branchesInScope(allBranches, scope).map((b) => ({
    id: b.id,
    name: b.name,
    isActive: b.isActive,
  }));

  return (
    <div>
      <PageHeader
        title="الخدمات"
        subtitle={`${services.length} خدمة في ${categories.length} تصنيف`}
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
      <ServicesManager
        categories={categories}
        services={services}
        branches={branches}
        practitioners={practitioners}
        limited={scope !== null}
      />
    </div>
  );
}
