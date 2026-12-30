import { redirect } from "next/navigation";
import { can, requirePermission } from "@/lib/auth";
import type { servicesPage } from "@clinica/core/server/screens/admin";
import { load, withQuery } from "@/lib/api";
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
  const { branch } = await searchParams;
  const { categories, services, branches, practitioners } = await load<typeof servicesPage>(
    withQuery("catalog", { branch })
  );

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
        limited={ctx.branchIds !== null}
      />
    </div>
  );
}
