import { Suspense } from "react";
import { redirect } from "next/navigation";
import LinkTabs from "@/components/general/link-tabs";
import { Activity, CalendarClock } from "lucide-react";
import { requireClinicMember } from "@/lib/auth";
import {
  listDoctorRules,
  listDoctorSlots,
  getDoctorByProfileId,
} from "@clinica/core/server/services/doctors";
import { listBranches } from "@clinica/core/server/services/branches";
import { listDoctorServiceOptions } from "@clinica/core/server/services/catalog";
import DoctorRulesTab, { type DoctorBranchOption } from "./_components/doctor-rules-tab";
import DoctorSlotsTab from "./_components/doctor-slots-tab";
import { CardGridSkeleton } from "@/components/ui/skeleton";

const TABS = [
  { key: "rules", label: "قواعد التوفر", icon: Activity },
  { key: "slots", label: "المواعيد المتاحة", icon: CalendarClock },
] as const;

type Tab = (typeof TABS)[number]["key"];

interface PageProps {
  searchParams: Promise<{ tab?: string }>;
}

export default async function DoctorSchedulePage({ searchParams }: PageProps) {
  const ctx = await requireClinicMember(["DOCTOR"]);
  const doctor = await getDoctorByProfileId(ctx.user.id, ctx.clinic.id);
  if (!doctor) redirect(`/`);

  const { tab } = await searchParams;
  const activeTab: Tab = (TABS.map((t) => t.key) as string[]).includes(tab ?? "")
    ? (tab as Tab)
    : "rules";

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-heading text-2xl font-bold text-foreground">جدول العمل</h1>
        <p className="mt-1 font-sans text-sm text-muted-foreground">
          أدِر قواعد توفرك ومواعيدك المتاحة
        </p>
      </div>

      <LinkTabs
        value={activeTab}
        tabs={TABS.map(({ key, label, icon: Icon }) => ({
          value: key,
          label,
          href: `/doctor/schedule?tab=${key}`,
          icon: <Icon />,
        }))}
        skeletons={{ rules: <CardGridSkeleton count={6} />, slots: <CardGridSkeleton count={6} /> }}
      >
        {/* Each panel behind its own Suspense: the header and tabs stay put. */}
        {activeTab === "rules" && (
          <Suspense key="rules" fallback={<CardGridSkeleton count={6} />}>
            <RulesContent
              doctorId={doctor.id}
              clinicId={ctx.clinic.id}
              branchIds={doctor.branchIds}
            />
          </Suspense>
        )}
        {activeTab === "slots" && (
          <Suspense key="slots" fallback={<CardGridSkeleton count={6} />}>
            <SlotsContent doctorId={doctor.id} />
          </Suspense>
        )}
      </LinkTabs>
    </div>
  );
}

async function RulesContent({
  doctorId,
  clinicId,
  branchIds,
}: {
  doctorId: string;
  clinicId: string;
  branchIds: string[];
}) {
  const [rules, branchRows] = await Promise.all([
    listDoctorRules(doctorId),
    listBranches(clinicId, { activeOnly: true }),
  ]);
  const branches: DoctorBranchOption[] = branchRows
    .filter((b) => branchIds.includes(b.id))
    .map((b) => ({
      id: b.id,
      name: b.name,
      hours: b.hours.map((h) => ({
        dayOfWeek: h.dayOfWeek,
        isClosed: h.isClosed,
        openTime: h.openTime,
        closeTime: h.closeTime,
      })),
    }));
  const services = await listDoctorServiceOptions(doctorId);
  return <DoctorRulesTab rules={rules} branches={branches} services={services} />;
}

async function SlotsContent({ doctorId }: { doctorId: string }) {
  const slots = await listDoctorSlots(doctorId);
  return <DoctorSlotsTab slots={slots} />;
}
