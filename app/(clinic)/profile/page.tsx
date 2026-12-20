import Link from "next/link";
import {
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  Clock,
  FileText,
  HeartPulse,
  Mail,
  Phone,
  Stethoscope,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import { requireClinicMember } from "@/lib/auth";
import { getPatientStats } from "@/server/services/appointments";
import { countPatientRecords } from "@/server/services/treatments";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { getPatientHealthProfile } from "@/server/services/health-profile";
import { patientLinks } from "@/server/services/liveSite";
import HealthProfileEditor from "@/components/health-profile/health-profile-editor";
import { ClinicPageShell, PageHero } from "@/components/landing/clinic-page-shell";
import { CARD_SHELL, LANDING_CONTAINER } from "@/components/landing/landing-ui";

// The patient's profile as a page of its own, opened from the avatar in the
// clinic home page's nav. Deliberately outside the dashboard shell: it belongs
// to the public-facing side of the clinic (same look, theme and fonts), with a
// way straight back home. Everything shown is scoped to the clinic this host serves.
export default async function PatientProfilePage() {
  // Non-patients are sent to their own role's home.
  const ctx = await requireClinicMember(["PATIENT"]);
  const { user, clinic } = ctx;

  const [stats, recordCount, health] = await Promise.all([
    getPatientStats(user.id, clinic.id),
    countPatientRecords(clinic.id, user.id),
    // Patient-visible questions only — staff-only ones never reach the patient.
    getPatientHealthProfile(clinic.id, user.id, { audience: "PATIENT" }),
  ]);
  const links = await patientLinks();
  const hasHealthForm = health.sections.some((s) => s.questions.length > 0);

  const fullName = user.profile.fullName;
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("") || "م";

  return (
    <ClinicPageShell clinic={clinic}>
      <PageHero
        kicker={`حسابي في ${clinic.name}`}
        title={fullName || "المريض"}
        subtitle={
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            {user.email && (
              <span className="inline-flex items-center gap-1.5" dir="ltr">
                <Mail className="h-4 w-4 text-accent" />
                {user.email}
              </span>
            )}
            {user.profile.phone && (
              <span className="inline-flex items-center gap-1.5" dir="ltr">
                <Phone className="h-4 w-4 text-accent" />
                {user.profile.phone}
              </span>
            )}
          </span>
        }
        aside={
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[28px] bg-accent font-heading text-3xl font-bold text-white shadow-[0_16px_36px_-12px_rgb(var(--brand-accent)/0.7)] ring-4 ring-white/10">
            {initials}
          </div>
        }
      />

      <div className={`${LANDING_CONTAINER} relative -mt-14 space-y-6 pb-16`}>
        {/* At-a-glance numbers for this clinic */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat icon={Clock} value={stats.upcoming} label="موعد قادم" />
          <Stat icon={CalendarCheck} value={stats.completed} label="زيارة مكتملة" />
          <Stat icon={FileText} value={recordCount} label="سجل علاجي" />
          <Stat icon={CalendarDays} value={stats.total} label="موعد إجمالاً" />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[7fr_5fr]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Edit form */}
            <section className={CARD_SHELL}>
              <CardHeader icon={UserCircle} title="البيانات الشخصية" />
              <div className="p-5 sm:p-6">
                <ProfileForm
                  email={user.email}
                  defaultFullName={fullName}
                  defaultPhone={user.profile.phone}
                />
              </div>
            </section>

            {hasHealthForm && (
              <section className={CARD_SHELL}>
                <CardHeader icon={HeartPulse} title="ملفي الصحي" />
                <div className="p-5 sm:p-6">
                  <HealthProfileEditor
                    mode="patient"
                    sections={health.sections}
                    answers={health.answers}
                  />
                </div>
              </section>
            )}
          </div>

          {/* Quick links */}
          <aside className="flex flex-col gap-3 lg:sticky lg:top-24">
            <QuickLink
              href={links.visits}
              icon={CalendarDays}
              label="مواعيدي"
              hint="القادمة والسابقة والسجل العلاجي"
            />
            <QuickLink href={links.book} icon={Stethoscope} label="احجز موعداً" hint="اختر طبيبك" />
          </aside>
        </div>
      </div>
    </ClinicPageShell>
  );
}

function CardHeader({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-border px-5 py-4">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <h2 className="font-heading text-base font-semibold text-heading">{title}</h2>
    </header>
  );
}

function Stat({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-border bg-surface p-4 shadow-[0_20px_40px_-24px_rgb(var(--brand-primary)/0.3)]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-accent">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="font-heading text-2xl font-bold tabular-nums leading-none text-heading">
          {value}
        </p>
        <p className="mt-1 font-sans text-xs text-text/55">{label}</p>
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  hint,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-[18px] border border-border bg-surface p-4 shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] transition-[border-color,box-shadow] hover:border-accent/50 hover:shadow-[0_20px_40px_-20px_rgb(var(--brand-primary)/0.25)]"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/[0.07] text-heading transition-colors group-hover:bg-primary group-hover:text-white">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-heading text-[15px] font-semibold text-heading">{label}</p>
        <p className="font-sans text-xs text-text/55">{hint}</p>
      </div>
      <ChevronLeft className="h-4 w-4 text-text/40 transition-colors group-hover:text-accent" />
    </Link>
  );
}
