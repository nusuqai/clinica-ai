import { requireClinicMember } from "@/lib/auth";
import type { appointmentPage } from "@clinica/core/server/screens/appointment";
import { load, route } from "@/lib/api";
import { ClinicPageShell } from "@/components/landing/clinic-page-shell";
import { PatientAppointmentView } from "@/components/landing/patient-appointment-view";

// The patient's own read-only view of one of their appointments. Patients have
// no dashboard shell (their home is the clinic landing page), so this page
// wears the clinic site's look — brand bar, theme, fonts — with a way back home.

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PatientAppointmentDetailPage({ params }: PageProps) {
  const { id } = await params;
  const { clinic } = await requireClinicMember(["PATIENT"]);

  const {
    appointment: appt,
    record,
    attachments,
  } = await load<typeof appointmentPage>(route`appointments/${id}`);

  return (
    <ClinicPageShell clinic={clinic} backHref="/#my-appointments" backLabel="مواعيدي">
      <PatientAppointmentView appt={appt} record={record} attachments={attachments} />
    </ClinicPageShell>
  );
}
