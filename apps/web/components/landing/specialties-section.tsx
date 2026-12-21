import { HeartPulse, Bone, Baby, Brain, Eye, Stethoscope, Ear, Pill } from "lucide-react";
import { BAND_WHITE, LANDING_CONTAINER, SectionIntro } from "./landing-ui";

const SPECIALTY_ICONS: Record<string, typeof HeartPulse> = {
  قلب: HeartPulse,
  "قلب وأوعية دموية": HeartPulse,
  عظام: Bone,
  أطفال: Baby,
  "مخ وأعصاب": Brain,
  عيون: Eye,
  "أنف وأذن وحنجرة": Ear,
  صيدلة: Pill,
};

function iconFor(specialty: string) {
  return SPECIALTY_ICONS[specialty] ?? Stethoscope;
}

interface Props {
  specialties: { id: string; name: string; count: number }[];
}

export function SpecialtiesSection({ specialties }: Props) {
  if (specialties.length === 0) return null;

  return (
    <section className={BAND_WHITE}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          kicker="الأقسام الطبية"
          title="التخصصات المتاحة"
          description="نغطي مجموعة واسعة من التخصصات الطبية"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {specialties.map((spec) => {
            const Icon = iconFor(spec.name);
            return (
              // Opens the booking block above with this specialty selected
              // (DoctorsClient reads the #specialty=… hash).
              <a
                key={spec.id}
                href={`#specialty=${spec.id}`}
                className="group flex items-center gap-4 rounded-[18px] border border-border bg-surface px-5 py-4 shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] transition-[border-color,box-shadow] duration-200 hover:border-accent/50 hover:shadow-[0_20px_40px_-20px_rgb(var(--brand-primary)/0.25)]"
              >
                <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] bg-primary transition-colors group-hover:bg-accent">
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-sm font-semibold text-text">
                    {spec.name}
                  </p>
                  <p className="mt-0.5 font-sans text-xs tabular-nums text-text/50">
                    {spec.count} طبيب
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
