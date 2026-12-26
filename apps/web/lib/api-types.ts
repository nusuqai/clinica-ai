import type { Json } from "@clinica/core/lib/json";
import type * as Whatsapp from "@clinica/core/lib/meta/whatsapp-config";
import type * as Appointments from "@clinica/core/server/services/appointments";
import type * as Doctors from "@clinica/core/server/services/doctors";
import type * as Health from "@clinica/core/server/services/health-profile";
import type * as Operations from "@clinica/core/server/services/operations";
import type * as Packages from "@clinica/core/server/services/packages";
import type * as Treatments from "@clinica/core/server/services/treatments";

// What the API's services answer, as the web app receives it: dates are ISO text. Types
// without a date can be imported from their service directly.

export type AppointmentDetailView = Json<Appointments.AppointmentDetailView>;
export type PatientAppointment = Json<Appointments.PatientAppointment>;
export type DoctorSlot = Json<Doctors.DoctorSlot>;
export type RuleRow = Json<Awaited<ReturnType<typeof Doctors.listDoctorRules>>[number]>;
export type OperationListItem = Json<Operations.OperationListItem>;
export type OperationDetail = Json<Operations.OperationDetail>;
export type PatientPackageView = Json<Packages.PatientPackageView>;
export type PatientHealthProfileView = Json<Health.PatientHealthProfileView>;
export type AnswerRevisionView = Json<Health.AnswerRevisionView>;
export type RecordableVisit = Json<Treatments.RecordableVisit>;
export type WhatsappConfigStatus = Json<Whatsapp.WhatsappConfigStatus>;
/** As a clinic sees its own numbers: without the webhook's secrets. */
export type WhatsappNumber = Omit<WhatsappConfigStatus, "webhookToken" | "verifyToken">;
