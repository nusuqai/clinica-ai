import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { requireClinicMember } from "@/lib/auth";
import type { doctorPatient } from "@clinica/core/server/screens/doctor";
import { load, route } from "@/lib/api";
import RecordTimeline from "@/components/medical/record-timeline";
import HealthProfileCard from "@/components/health-profile/health-profile-card";
import EditHealthProfileModal from "@/components/health-profile/edit-health-profile-modal";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DoctorPatientHistoryPage({ params }: PageProps) {
  const { id } = await params;
  await requireClinicMember(["DOCTOR"]);

  // A patient they have never had an appointment with is a 404, not an empty page.
  const { patient, records, health, healthRevisions } = await load<typeof doctorPatient>(
    route`doctor/patients/${id}`
  );

  return (
    <div>
      <Link
        href="/doctor/patients"
        className="mb-6 inline-flex items-center gap-1.5 font-sans text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى المرضى
      </Link>

      <Card className="mb-6 flex flex-wrap items-center gap-4 p-5">
        <Avatar className="h-12 w-12 rounded-2xl">
          <AvatarFallback className="rounded-2xl bg-accent/10 font-sans text-lg font-bold text-accent">
            {patient.fullName.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h1 className="font-heading text-xl font-bold text-foreground">{patient.fullName}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3 font-sans text-sm text-muted-foreground">
            {patient.phone && (
              <span className="flex items-center gap-1.5" dir="ltr">
                <Phone className="h-3.5 w-3.5" />
                {patient.phone}
              </span>
            )}
            <span>{records.length} زيارة مسجّلة</span>
          </div>
        </div>
      </Card>

      <div className="mb-6">
        <HealthProfileCard
          profile={health}
          revisions={healthRevisions}
          action={
            <EditHealthProfileModal
              patientId={id}
              sections={health.sections}
              answers={health.answers}
            />
          }
        />
      </div>

      <h2 className="mb-4 font-heading text-lg font-bold text-foreground">السجل العلاجي</h2>
      <RecordTimeline
        records={records}
        emptyMessage="لا يوجد سجل علاجي لهذا المريض بعد"
        appointmentBasePath="/doctor/appointments"
      />
    </div>
  );
}
