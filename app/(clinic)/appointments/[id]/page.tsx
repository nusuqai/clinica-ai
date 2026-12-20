import { notFound } from "next/navigation";
import { requireClinicMember } from "@/lib/auth";
import { authorizeAppointmentView } from "@/server/services/appointmentAccess";
import { getAppointmentForDetail } from "@/server/services/appointments";
import { patientLinks } from "@/server/services/liveSite";
import { getRecordForAppointment } from "@/server/services/treatments";
import { listAppointmentAttachments } from "@/server/services/attachments";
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

  const access = await authorizeAppointmentView(id);
  if (!access.ok) notFound();

  const appt = await getAppointmentForDetail(id, access.clinicId);
  if (!appt) notFound();

  const [record, attachments] = await Promise.all([
    getRecordForAppointment(id, access.clinicId),
    listAppointmentAttachments(id, access.clinicId),
  ]);

  const links = await patientLinks();
  return (
    <ClinicPageShell clinic={clinic} backHref={links.visits} backLabel="مواعيدي">
      <PatientAppointmentView appt={appt} record={record} attachments={attachments} links={links} />
    </ClinicPageShell>
  );
}
