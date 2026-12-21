import { Suspense } from "react";
import { Await } from "@/components/general/await";
import { PendingNavigationProvider, PendingSwap } from "@/components/general/pending-navigation";
import { TableSkeleton } from "@/components/ui/skeleton";
import { FilterBar } from "@/components/ui/filter-bar";
import PageHeader from "@/components/admin/page-header";
import { clinicsPageAction } from "@/server/actions/clinics";
import ClinicsTable from "./_components/clinics-table";
import NewClinicButton from "./_components/new-clinic-button";

interface PageProps {
  searchParams: Promise<{ q?: string; active?: string }>;
}

export default async function PlatformClinicsPage({ searchParams }: PageProps) {
  const { q, active } = await searchParams;
  const filters = { query: q, active };
  // Not awaited: the page renders at once and the table streams in behind a
  // Suspense fallback keyed by the filters.
  const clinicsPromise = clinicsPageAction(filters, 1);

  return (
    <PendingNavigationProvider>
      <PageHeader
        title="العيادات"
        subtitle="افتح أي عيادة لإدارة كل ما يخصها من صفحة واحدة."
        action={<NewClinicButton />}
      />
      <FilterBar
        fields={[
          { type: "search", param: "q", placeholder: "بحث باسم العيادة أو النطاق..." },
          {
            type: "select",
            param: "active",
            allLabel: "كل العيادات",
            options: [
              { value: "active", label: "نشطة" },
              { value: "inactive", label: "موقوفة" },
            ],
          },
        ]}
      />
      <PendingSwap fallback={<TableSkeleton columns={6} rows={8} />}>
        <Suspense key={JSON.stringify(filters)} fallback={<TableSkeleton columns={6} rows={8} />}>
          <Await promise={clinicsPromise}>
            {(clinics) => <ClinicsTable initial={clinics} filters={filters} />}
          </Await>
        </Suspense>
      </PendingSwap>
    </PendingNavigationProvider>
  );
}
