import { UserSearch, CalendarCheck, Stethoscope } from "lucide-react";
import { BAND_WHITE, LANDING_CONTAINER, SectionIntro, pad2 } from "./landing-ui";

const STEPS = [
  {
    icon: UserSearch,
    title: "اختر طبيبك",
    description: "تصفح قائمة الأطباء حسب التخصص واختر الأنسب لحالتك.",
  },
  {
    icon: CalendarCheck,
    title: "احجز موعدك",
    description: "اختر اليوم والوقت المتاح لدى الطبيب في ثوانٍ معدودة.",
  },
  {
    icon: Stethoscope,
    title: "احصل على الرعاية",
    description: "احضر في الموعد المحدد واستلم تأكيد الحجز فوراً.",
  },
];

const SOLO_FIRST_STEP = {
  icon: Stethoscope,
  title: "تعرّف على طبيبك",
  description: "اطّلع على تخصص الطبيب وخبراته وأسعار الكشف قبل الحجز.",
};

/** `solo`: a single-doctor clinic — there is no doctor to choose. */
export function HowItWorksSection({ solo = false }: { solo?: boolean }) {
  const steps = solo ? [SOLO_FIRST_STEP, ...STEPS.slice(1)] : STEPS;
  return (
    <section className={BAND_WHITE}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          kicker="خطوات الحجز"
          title="كيف تحجز موعدك؟"
          description="ثلاث خطوات بسيطة تفصلك عن موعدك الطبي"
        />

        <ol className="grid gap-7 md:grid-cols-3 md:gap-0">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="flex flex-col gap-2.5 md:border-e md:border-border md:px-6 md:first:ps-0 md:last:border-e-0 md:last:pe-0"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-[46px] w-[46px] items-center justify-center rounded-[14px] border border-border bg-background">
                    <Icon className="h-5 w-5 text-accent" />
                  </div>
                  <span className="font-heading text-[32px] font-light tabular-nums text-accent/60">
                    {pad2(i + 1)}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-semibold text-text">{step.title}</h3>
                <p className="font-sans text-sm leading-relaxed text-text/60">{step.description}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
