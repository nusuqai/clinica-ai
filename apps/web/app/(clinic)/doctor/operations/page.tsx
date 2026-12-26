import { requireClinicMember } from "@/lib/auth";
import type { doctorOperations } from "@clinica/core/server/screens/doctor";
import { load } from "@/lib/api";
import OperationsTable from "@/components/operations/operations-table";

// The surgeon's own operations, read only — the front desk runs the cases.
export default async function DoctorOperationsPage() {
  await requireClinicMember(["DOCTOR"]);
  const { open, past } = await load<typeof doctorOperations>("doctor/operations");

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground">العمليات</h1>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          العمليات التي أنت الجرّاح فيها — يرتّبها فريق العيادة.
        </p>
      </div>
      <OperationsTable
        items={open}
        basePath={null}
        showMoney={false}
        emptyMessage="لا توجد عمليات قادمة"
      />
      {past.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-4 font-heading text-lg font-bold text-foreground">السابقة</h2>
          <OperationsTable items={past} basePath={null} showMoney={false} />
        </section>
      )}
    </div>
  );
}
