import { ShieldCheck, Zap, Clock3, Lock } from "lucide-react";
import { BAND_CANVAS, LANDING_CONTAINER, SectionIntro } from "./landing-ui";

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "أطباء موثوقون",
    description: "جميع الأطباء على المنصة معتمدون ومتحقق من بياناتهم المهنية.",
  },
  {
    icon: Zap,
    title: "تأكيد فوري",
    description: "احجز موعدك واحصل على تأكيد الحجز مباشرة دون انتظار.",
  },
  {
    icon: Clock3,
    title: "متاح على مدار الساعة",
    description: "احجز في أي وقت يناسبك، ليلاً أو نهاراً، دون الحاجة لمكالمة هاتفية.",
  },
  {
    icon: Lock,
    title: "بياناتك آمنة",
    description: "نتعامل مع بياناتك الطبية والشخصية بأعلى معايير الخصوصية والأمان.",
  },
];

const SOLO_FIRST_FEATURE = {
  icon: ShieldCheck,
  title: "طبيب موثوق",
  description: "بيانات الطبيب المهنية معتمدة ومتحقق منها.",
};

export function FeaturesSection({ solo = false }: { solo?: boolean }) {
  const features = solo ? [SOLO_FIRST_FEATURE, ...FEATURES.slice(1)] : FEATURES;
  return (
    <section className={BAND_CANVAS}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          kicker="مميزات الحجز"
          title="لماذا تختار ClinicaAI؟"
          description="تجربة حجز طبية مصممة لراحتك وثقتك"
        />

        {/* One panel split by hairlines (the 1px gap shows the border color). */}
        <div className="grid gap-px overflow-hidden rounded-[18px] border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="flex flex-col gap-2.5 bg-surface p-6">
                <div className="mb-1.5 flex h-[46px] w-[46px] items-center justify-center rounded-[14px] border border-border bg-background">
                  <Icon className="h-5 w-5 text-accent" />
                </div>
                <h3 className="font-heading text-base font-semibold text-text">{feature.title}</h3>
                <p className="font-sans text-sm leading-relaxed text-text/60">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
