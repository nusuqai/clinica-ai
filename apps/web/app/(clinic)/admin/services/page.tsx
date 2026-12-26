import { redirect } from "next/navigation";
import { can, requirePermission } from "@/lib/auth";
import type { servicesPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import ServicesManager from "./_components/services-manager";

export default async function AdminServicesPage() {
  const ctx = await requirePermission(["services", "offers"]);
  // Offers-only members land on their own tab.
  if (!can(ctx, "services")) redirect("/admin/services/offers");
  const { categories, services, branches, practitioners } =
    await load<typeof servicesPage>("catalog");

  return (
    <div>
      <PageHeader
        title="الخدمات"
        subtitle={`${services.length} خدمة في ${categories.length} تصنيف`}
      />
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
