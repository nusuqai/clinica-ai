import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Phone,
  Mail,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  FileText,
} from "lucide-react";
import { Role } from "@prisma/client";
import { can, requirePermission } from "@/lib/auth";
import { getClinicUser } from "@/server/services/users";
import { listPatientRecords, listRecordableVisits } from "@/server/services/treatments";
import { listAttachmentsForAppointments } from "@/server/services/attachments";
import RecordTimeline from "@/components/medical/record-timeline";
import RecordRevisions from "@/components/medical/record-revisions";
import AppointmentAttachments from "@/components/appointments/appointment-attachments";
import AdminRecordModal from "@/components/medical/admin-record-modal";
import HealthProfileCard from "@/components/health-profile/health-profile-card";
import EditHealthProfileModal from "@/components/health-profile/edit-health-profile-modal";
import { getPatientHealthProfile, listAnswerRevisions } from "@/server/services/health-profile";
import EditPatientModal from "./_components/edit-patient-modal";
import HomeBranchPicker from "./_components/home-branch-picker";
import { getHomeBranch } from "@/server/services/campaigns/audience";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import PatientPackagesSection from "@/components/packages/patient-packages-section";
import { listPatientPackages, listPackages } from "@/server/services/packages";
import { listCategories, listServices } from "@/server/services/catalog";
import { branchesInScope, listBranches } from "@/server/services/branches";
import { listOperations, operationFormOptions } from "@/server/services/operations";
import OperationsTable from "@/components/operations/operations-table";
import NewOperationButton from "@/components/operations/new-operation-button";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string }>;
}

// Shown once after "إضافة مريض" lands here (see AddPatientModal).
const ADDED_NOTICE: Record<string, { variant: "success" | "warning"; text: string }> = {
  created: { variant: "success", text: "تمت إضافة المريض. يمكنه التواصل والحجز عبر واتساب برقمه." },
  invited: {
    variant: "success",
    text: "تمت إضافة المريض وأُرسل إلى بريده رابط لتعيين كلمة المرور، وبعدها يدخل إلى الموقع بنفس الحساب.",
  },
  linked: {
    variant: "success",
    text: "هذا الرقم له حساب مسبق على المنصة، فتم ربطه بالعيادة كمريض دون تغيير بيانات حسابه.",
  },
  emailError: {
    variant: "warning",
    text: "تمت إضافة المريض لكن تعذّر ربط البريد الإلكتروني. أضِفه من «تعديل».",
  },
};

export default async function UserDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const notice = ADDED_NOTICE[(await searchParams).added ?? ""];
  const ctx = await requirePermission("patients");
  const { clinic } = ctx;

  // Patients only: team members and doctors are managed on their own pages, and
  // "manage patients" must not double as a way to edit a colleague's account.
  const user = await getClinicUser(id, clinic.id);
  if (!user || user.role !== Role.PATIENT) notFound();

  // The clinical history is its own permission — a receptionist may manage a
  // patient's contact details without reading their medical record.
  const canViewRecords = can(ctx, "medical_records");

  // Clinic-scoped: this clinic's records only. The same person's history at
  // another clinic is not this admin's to see.
  // Completed visits without a record feed the admin's "add record" form —
  // admins may only document a visit that actually happened.
  const isPatient = canViewRecords;
  const [records, recordableVisits, health, healthRevisions] = isPatient
    ? await Promise.all([
        listPatientRecords({ clinicId: clinic.id, patientId: id }),
        listRecordableVisits(clinic.id, id),
        getPatientHealthProfile(clinic.id, id),
        listAnswerRevisions(clinic.id, id),
      ])
    : [[], [], null, []];

  // Files attached to those visits, so each record shows its own attachments
  // (lab results, x-rays, documents) inline alongside the clinical details.
  const appointmentIds = records.flatMap((r) => (r.appointmentId ? [r.appointmentId] : []));
  const attachmentsByAppointment = await listAttachmentsForAppointments(appointmentIds, clinic.id);

  // Packages: their own permission (selling / adjusting credit).
  const canPackages = can(ctx, "patient_packages");
  const packagesData = canPackages
    ? await Promise.all([
        listPatientPackages(clinic.id, id, ctx.branchIds),
        listPackages(clinic.id, ctx.branchIds),
        listBranches(clinic.id, { activeOnly: true }),
        listCategories(clinic.id),
        listServices(clinic.id, null),
      ])
    : null;

  // Operations: their own permission (the surgical cases this patient has here).
  const operationsData = can(ctx, "operations")
    ? await Promise.all([
        listOperations(clinic.id, ctx.branchIds, { patientId: id }),
        operationFormOptions(clinic.id, ctx.branchIds),
      ])
    : null;

  // Home branch: which branch's number sends this patient campaigns.
  const [homeBranch, activeBranches] = await Promise.all([
    getHomeBranch(clinic.id, id),
    listBranches(clinic.id, { activeOnly: true }),
  ]);

  const initials = user.fullName
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("");

  return (
    <div>
      <Link
        href={`/admin/patients`}
        className="mb-6 inline-flex items-center gap-1.5 font-sans text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowRight className="h-4 w-4" />
        العودة إلى المرضى
      </Link>

      {notice && (
        <Alert variant={notice.variant} className="mb-4">
          {notice.text}
        </Alert>
      )}

      <Card className="p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Avatar className="h-16 w-16 rounded-2xl">
            <AvatarFallback className="rounded-2xl bg-primary/10 font-sans text-xl font-bold text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-bold text-foreground">{user.fullName}</h1>
              <Badge>مريض</Badge>
              {user.claimed ? (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" />
                  حساب مُفعّل
                </Badge>
              ) : (
                <Badge variant="warning">
                  <ShieldAlert className="h-3 w-3" />
                  لم يُفعّل الدخول للموقع
                </Badge>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-4">
              {user.claimed && user.email && (
                <span
                  className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground"
                  dir="ltr"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {user.email}
                </span>
              )}
              {user.phone && (
                <span
                  className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground"
                  dir="ltr"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {user.phone}
                </span>
              )}
              <span className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                {user.appointmentCount} موعد إجمالاً
              </span>
              {activeBranches.length > 1 && (
                <HomeBranchPicker
                  profileId={user.id}
                  branches={activeBranches.map((b) => ({ id: b.id, name: b.name }))}
                  value={homeBranch.branchId}
                  manual={homeBranch.manual}
                  computedBranchId={homeBranch.computedBranchId}
                />
              )}
              {canViewRecords && (
                <span className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  {records.length} زيارة مسجّلة
                </span>
              )}
            </div>
          </div>

          <div className="flex-shrink-0">
            <EditPatientModal
              userId={user.id}
              fullName={user.fullName}
              phone={user.phone}
              email={user.email}
              claimed={user.claimed}
            />
          </div>
        </div>
      </Card>

      {packagesData && (
        <PatientPackagesSection
          patientId={user.id}
          packages={packagesData[0]}
          sellable={packagesData[1]
            .filter((p) => p.isActive)
            .map((p) => ({
              id: p.id,
              name: p.name,
              allBranches: p.allBranches,
              branchIds: p.branches.map((b) => b.branchId),
            }))}
          branches={branchesInScope(packagesData[2], ctx.branchIds).map((b) => ({
            id: b.id,
            name: b.name,
          }))}
          names={{
            categories: Object.fromEntries(packagesData[3].map((c) => [c.id, c.name])),
            services: Object.fromEntries(packagesData[4].map((s) => [s.id, s.name])),
          }}
        />
      )}

      {operationsData && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-foreground">العمليات</h2>
            <NewOperationButton
              size="sm"
              options={operationsData[1]}
              patient={{ id: user.id, fullName: user.fullName, phone: user.phone }}
            />
          </div>
          <OperationsTable
            items={operationsData[0].items}
            basePath="/admin/operations"
            showPatient={false}
            emptyMessage="لا توجد عمليات لهذا المريض"
          />
        </section>
      )}

      {/* Health profile + clinical history — only for members who may manage
          medical records. */}
      {isPatient && health && (
        <section className="mt-6">
          <HealthProfileCard
            profile={health}
            revisions={healthRevisions}
            action={
              <EditHealthProfileModal
                patientId={user.id}
                sections={health.sections}
                answers={health.answers}
              />
            }
          />
        </section>
      )}

      {isPatient && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-foreground">السجل العلاجي</h2>
            <AdminRecordModal
              mode="create"
              patientId={user.id}
              patientName={user.fullName}
              visits={recordableVisits}
            />
          </div>
          <RecordTimeline
            records={records}
            emptyMessage="لا يوجد سجل علاجي لهذا المريض بعد"
            appointmentBasePath="/admin/appointments"
            renderRevisionBadge={(record) => <RecordRevisions record={record} />}
            renderAttachments={(record) =>
              record.appointmentId ? (
                <AppointmentAttachments
                  appointmentId={record.appointmentId}
                  attachments={attachmentsByAppointment[record.appointmentId] ?? []}
                  canManage
                />
              ) : null
            }
            recordAction={(record) => (
              <AdminRecordModal
                mode="edit"
                patientId={user.id}
                patientName={user.fullName}
                record={record}
              />
            )}
          />
        </section>
      )}
    </div>
  );
}
