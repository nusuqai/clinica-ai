import { Role } from "@prisma/client";
import { requireClinicMember } from "@/lib/auth";
import type { appointmentPage } from "@clinica/core/server/screens/appointment";
import { load, route } from "@/lib/api";
import AppointmentDetail from "@/components/appointments/appointment-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DoctorAppointmentDetailPage({ params }: PageProps) {
  const { id } = await params;
  await requireClinicMember(["DOCTOR"]);

  const {
    appointment: appt,
    record,
    attachments,
    canEdit,
  } = await load<typeof appointmentPage>(route`appointments/${id}`);

  return (
    <AppointmentDetail
      appt={appt}
      record={record}
      attachments={attachments}
      viewerRole={Role.DOCTOR}
      canEdit={canEdit}
      backHref="/doctor/appointments"
      backLabel="المواعيد"
      patientHistoryHref={`/doctor/patients/${appt.patient.id}`}
      canSetTime
    />
  );
}
