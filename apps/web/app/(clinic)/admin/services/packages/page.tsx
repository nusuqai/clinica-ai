import { requirePermission } from "@/lib/auth";
import type { packagesPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import PackagesManager from "./_components/packages-manager";

export default async function AdminPackagesPage() {
  const ctx = await requirePermission("services");
  const { packages, categories, services, branches } =
    await load<typeof packagesPage>("catalog/packages");

  return (
    <div>
      <PageHeader
        title="الباقات"
        subtitle="رصيد مدفوع مقدماً (نبضات، وحدات أو جلسات) يستهلكه المريض على زياراته"
      />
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
