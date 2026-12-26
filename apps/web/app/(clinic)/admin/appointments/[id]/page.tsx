import { Role } from "@prisma/client";
import { can, requirePermission } from "@/lib/auth";
import type { appointmentPage } from "@clinica/core/server/screens/appointment";
import { load, route } from "@/lib/api";
import AppointmentDetail from "@/components/appointments/appointment-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminAppointmentDetailPage({ params }: PageProps) {
  const { id } = await params;
  const ctx = await requirePermission(["appointments", "medical_records"]);

  const {
    appointment: appt,
    record,
    attachments,
    canEdit,
    canViewRecords,
  } = await load<typeof appointmentPage>(route`appointments/${id}`);

  return (
    <AppointmentDetail
      appt={appt}
      record={record}
      attachments={attachments}
      viewerRole={Role.ADMIN}
      canEdit={canEdit}
      showRecords={canViewRecords}
      canSetTime={can(ctx, "appointments")}
      backHref={can(ctx, "appointments") ? "/admin/appointments" : "/admin"}
      backLabel={can(ctx, "appointments") ? "المواعيد" : "الرئيسية"}
      patientHistoryHref={can(ctx, "patients") ? `/admin/patients/${appt.patient.id}` : undefined}
    />
  );
}
