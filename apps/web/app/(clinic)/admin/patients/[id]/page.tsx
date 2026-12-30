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
import { requirePermission } from "@/lib/auth";
import type { patientPage } from "@clinica/core/server/screens/admin";
import { load, route } from "@/lib/api";
import RecordTimeline from "@/components/medical/record-timeline";
import RecordRevisions from "@/components/medical/record-revisions";
import AppointmentAttachments from "@/components/appointments/appointment-attachments";
import AdminRecordModal from "@/components/medical/admin-record-modal";
import HealthProfileCard from "@/components/health-profile/health-profile-card";
import EditHealthProfileModal from "@/components/health-profile/edit-health-profile-modal";
import EditPatientModal from "./_components/edit-patient-modal";
import HomeBranchPicker from "./_components/home-branch-picker";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import PatientPackagesSection from "@/components/packages/patient-packages-section";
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
  await requirePermission("patients");

  // The medical history, packages and operations are permissions of their own: null
  // without them. A receptionist may manage a patient's contact details alone.
  const {
    patient: user,
    medical,
    packages,
    operations,
    home,
  } = await load<typeof patientPage>(route`patients/${id}`);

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
              {home.branches.length > 1 && (
                <HomeBranchPicker
                  profileId={user.id}
                  branches={home.branches}
                  value={home.branchId}
                  manual={home.manual}
                  computedBranchId={home.computedBranchId}
                />
              )}
              {medical && (
                <span className="flex items-center gap-1.5 font-sans text-sm text-muted-foreground">
                  <FileText className="h-3.5 w-3.5" />
                  {medical.records.length} زيارة مسجّلة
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

      {packages && (
        <PatientPackagesSection
          patientId={user.id}
          packages={packages.owned}
          sellable={packages.sellable}
          branches={packages.branches}
          names={packages.names}
        />
      )}

      {operations && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-foreground">العمليات</h2>
            <NewOperationButton
              size="sm"
              options={operations.options}
              patient={{ id: user.id, fullName: user.fullName, phone: user.phone }}
            />
          </div>
          <OperationsTable
            items={operations.items}
            basePath="/admin/operations"
            showPatient={false}
            emptyMessage="لا توجد عمليات لهذا المريض"
          />
        </section>
      )}

      {/* Health profile + clinical history — only for members who may manage
          medical records. */}
      {medical && (
        <section className="mt-6">
          <HealthProfileCard
            profile={medical.health}
            revisions={medical.healthRevisions}
            action={
              <EditHealthProfileModal
                patientId={user.id}
                sections={medical.health.sections}
                answers={medical.health.answers}
              />
            }
          />
        </section>
      )}

      {medical && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-foreground">السجل العلاجي</h2>
            <AdminRecordModal
              mode="create"
              patientName={user.fullName}
              visits={medical.recordableVisits}
            />
          </div>
          <RecordTimeline
            records={medical.records}
            emptyMessage="لا يوجد سجل علاجي لهذا المريض بعد"
            appointmentBasePath="/admin/appointments"
            renderRevisionBadge={(record) => <RecordRevisions record={record} />}
            renderAttachments={(record) =>
              record.appointmentId ? (
                <AppointmentAttachments
                  appointmentId={record.appointmentId}
                  attachments={medical.attachments[record.appointmentId] ?? []}
                  canManage
                />
              ) : null
            }
            recordAction={(record) => (
              <AdminRecordModal mode="edit" patientName={user.fullName} record={record} />
            )}
          />
        </section>
      )}
    </div>
  );
}
