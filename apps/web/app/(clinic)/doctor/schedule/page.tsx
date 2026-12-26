import { Suspense } from "react";
import LinkTabs from "@/components/general/link-tabs";
import { Activity, CalendarClock } from "lucide-react";
import { requireClinicMember } from "@/lib/auth";
import type { doctorRules, doctorSlots } from "@clinica/core/server/screens/doctor";
import { load } from "@/lib/api";
import DoctorRulesTab from "./_components/doctor-rules-tab";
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
  await requireClinicMember(["DOCTOR"]);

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
            <RulesContent />
          </Suspense>
        )}
        {activeTab === "slots" && (
          <Suspense key="slots" fallback={<CardGridSkeleton count={6} />}>
            <SlotsContent />
          </Suspense>
        )}
      </LinkTabs>
    </div>
  );
}

async function RulesContent() {
  const { rules, branches, services } = await load<typeof doctorRules>("doctor/rules");
  return <DoctorRulesTab rules={rules} branches={branches} services={services} />;
}

async function SlotsContent() {
  return <DoctorSlotsTab slots={await load<typeof doctorSlots>("doctor/slots")} />;
}
