import type { PatientAppointment } from "@clinica/core/server/services/appointments";
import type { TreatmentRecordView } from "@clinica/core/server/services/treatments";
import type { Paginated } from "@clinica/core/lib/pagination";
import { PatientHistoryPanels } from "@/components/landing/patient-history-panels";
import { RecordsPanel } from "@/components/landing/records-panel";
import type { PastVisit } from "@clinica/core/server/services/patientPortal";
import { PastVisitsList } from "@/components/landing/past-visits-list";
import { UpcomingAppointments } from "@/components/landing/upcoming-appointments";
import Link from "next/link";
import { CalendarCheck, CalendarDays, FileText, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BAND_CANVAS, BAND_WHITE, LANDING_CONTAINER, SectionIntro } from "./landing-ui";

export { describeWhen } from "./appointment-when";

// The signed-in patient's area on the clinic's own home page, after the booking
// section: upcoming bookings as a card deck, then past visits and the treatment
// record as tabs — so a patient who opens demo.clinica… sees their history
// without going into the dashboard. Everything passed in is already scoped to
// this clinic.

interface MyAppointmentsSectionProps {
  /** Section numbers in the page sequence: upcoming, then past visits. */
  index: number;
  clinicName: string;
  /** Upcoming bookings, nearest first. */
  appointments: PatientAppointment[];
  /** First page of completed visits, newest first; the rest load on scroll. */
  pastVisits: Paginated<PastVisit>;
  /** First page of the treatment record, newest first; the rest load on scroll. */
  records: Paginated<TreatmentRecordView>;
  /** Doctors the patient has seen here — options of the history filters. */
  historyDoctors: { id: string; name: string }[];
  stats: { upcoming: number; completed: number; total: number };
}

export function MyAppointmentsSection({
  index,
  clinicName,
  appointments,
  pastVisits,
  records,
  historyDoctors,
  stats,
}: MyAppointmentsSectionProps) {
  const hasHistory = pastVisits.total > 0 || records.total > 0;
  return (
    <>
      <section id="my-appointments" className={BAND_CANVAS}>
        <div className={LANDING_CONTAINER}>
          <SectionIntro
            index={index}
            kicker="مواعيدي"
            title="مواعيدي القادمة"
            description={
              stats.upcoming === 0
                ? "لا توجد لديك مواعيد قادمة حالياً — احجز موعدك القادم في ثوانٍ."
                : "تابع مواعيدك القادمة، واطّلع على تفاصيلها أو ألغِها عند الحاجة."
            }
          />
          <UpcomingAppointments
            clinicName={clinicName}
            appointments={appointments}
            stats={stats}
            recordCount={records.total}
          />
        </div>
      </section>

      {hasHistory && (
        <section id="past-visits" className={BAND_WHITE}>
          <div className={LANDING_CONTAINER}>
            <SectionIntro
              index={index + 1}
              kicker="زياراتي السابقة"
              title="سجل زياراتي"
              description="زياراتك المكتملة وسجلك العلاجي في هذه العيادة، مع إمكانية البحث والتصفية."
            />
            <PatientHistoryPanels
              completedCount={stats.completed}
              recordCount={records.total}
              pastVisits={<PastVisitsList initial={pastVisits} doctors={historyDoctors} />}
              records={<RecordsPanel initial={records} doctors={historyDoctors} />}
            />
          </div>
        </section>
      )}
    </>
  );
}

// ─── Signed out (or staff) ────────────────────────────────────────────────────

const PERKS = [
  { icon: CalendarDays, title: "مواعيدك القادمة", text: "تابعها وألغِها عند الحاجة" },
  { icon: CalendarCheck, title: "زياراتك السابقة", text: "كل زيارة مع تفاصيلها" },
  { icon: FileText, title: "سجلك العلاجي", text: "التشخيص والروشتات في مكان واحد" },
];

/**
 * The "مواعيدي" section for anyone who isn't a signed-in patient: what they'll
 * find here, and the way in. Staff accounts see the note without the buttons.
 */
export function MyAppointmentsSignIn({
  index,
  isAuthenticated,
  loginHref,
  registerHref,
}: {
  index: number;
  isAuthenticated: boolean;
  loginHref: string;
  registerHref: string;
}) {
  return (
    <section id="my-appointments" className={BAND_CANVAS}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          index={index}
          kicker="مواعيدي"
          title="مواعيدي وسجل زياراتي"
          description="مواعيدك القادمة وزياراتك السابقة وسجلك العلاجي، كلها في صفحة العيادة."
        />
        <div className="relative isolate overflow-hidden rounded-[26px] bg-primary p-6 text-white shadow-[0_34px_70px_-30px_rgb(var(--brand-primary)/0.6)] sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-28 -z-10 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.35),transparent_68%)]"
          />
          <div className="grid items-center gap-8 lg:grid-cols-[5fr_7fr]">
            <div>
              <h3 className="text-balance font-heading text-2xl font-bold leading-snug sm:text-[28px]">
                {isAuthenticated ? "هذا القسم مخصص لحسابات المرضى" : "سجّل دخولك لعرض مواعيدك"}
              </h3>
              <div className="my-4 h-[3px] w-[54px] rounded-full bg-gradient-to-l from-accent/50 to-accent" />
              <p className="font-sans text-[15px] leading-relaxed text-white/75">
                {isAuthenticated
                  ? "يرى المريض هنا مواعيده وزياراته وسجله العلاجي عند الدخول بحسابه."
                  : "أنشئ حساباً مجانياً أو سجّل دخولك لتتابع مواعيدك وسجلك العلاجي في هذه العيادة."}
              </p>
              {!isAuthenticated && (
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    asChild
                    className="h-auto gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent/90"
                  >
                    <Link href={loginHref}>
                      <LogIn className="h-4 w-4" />
                      تسجيل الدخول
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-auto gap-2 rounded-xl border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
                  >
                    <Link href={registerHref}>
                      <UserPlus className="h-4 w-4" />
                      إنشاء حساب
                    </Link>
                  </Button>
                </div>
              )}
            </div>
            <ul className="grid gap-3 sm:grid-cols-3">
              {PERKS.map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-sm"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="mt-3 font-heading text-base font-semibold">{title}</p>
                  <p className="mt-1 font-sans text-xs leading-relaxed text-white/65">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
