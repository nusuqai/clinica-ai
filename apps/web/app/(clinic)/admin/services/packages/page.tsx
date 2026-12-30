import { requirePermission } from "@/lib/auth";
import type { packagesPage } from "@clinica/core/server/screens/admin";
import { load, withQuery } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import { FilterBar } from "@/components/ui/filter-bar";
import PackagesManager from "./_components/packages-manager";

interface PageProps {
  searchParams: Promise<{ branch?: string }>;
}

export default async function AdminPackagesPage({ searchParams }: PageProps) {
  const ctx = await requirePermission("services");
  const { branch } = await searchParams;
  const { packages, categories, services, branches } = await load<typeof packagesPage>(
    withQuery("catalog/packages", { branch })
  );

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
        services={services}
        branches={branches}
        limited={ctx.branchIds !== null}
      />
    </div>
  );
}
