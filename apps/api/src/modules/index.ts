import { AiAgentModule } from "./ai-agent/ai-agent.module";
import { AppointmentsModule } from "./appointments/appointments.module";
import { AuthModule } from "./auth/auth.module";
import { CampaignsModule } from "./campaigns/campaigns.module";
import { CatalogModule } from "./catalog/catalog.module";
import { ClinicModule } from "./clinic/clinic.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DoctorPortalModule } from "./doctor-portal/doctor-portal.module";
import { DoctorsModule } from "./doctors/doctors.module";
import { ExportsModule } from "./exports/exports.module";
import { HealthModule } from "./health/health.module";
import { InboxModule } from "./inbox/inbox.module";
import { JobsModule } from "./jobs/jobs.module";
import { MedicalRecordsModule } from "./medical-records/medical-records.module";
import { OperationsModule } from "./operations/operations.module";
import { PatientPortalModule } from "./patient-portal/patient-portal.module";
import { PatientsModule } from "./patients/patients.module";
import { PlatformModule } from "./platform/platform.module";
import { QuickRepliesModule } from "./quick-replies/quick-replies.module";
import { SiteModule } from "./site/site.module";
import { StaffAssistantModule } from "./staff-assistant/staff-assistant.module";
import { TeamModule } from "./team/team.module";
import { WebhooksModule } from "./webhooks/webhooks.module";
import { WhatsappModule } from "./whatsapp/whatsapp.module";

/** One module per area of the product. A new one is added here. */
export const FEATURE_MODULES = [
  AuthModule,
  HealthModule,
  SiteModule,
  DashboardModule,
  ClinicModule,
  TeamModule,
  CatalogModule,
  DoctorsModule,
  DoctorPortalModule,
  PatientsModule,
  PatientPortalModule,
  AppointmentsModule,
  MedicalRecordsModule,
  OperationsModule,
  InboxModule,
  QuickRepliesModule,
  CampaignsModule,
  AiAgentModule,
  WhatsappModule,
  ExportsModule,
  StaffAssistantModule,
  PlatformModule,
  WebhooksModule,
  JobsModule,
];
