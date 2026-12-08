import { Users, CheckCircle, Clock3, Smile, Award } from "lucide-react";

interface Props {
  doctorCount: number;
  appointmentCount: number;
  /** Solo-doctor clinic: years of experience replace the doctor count. */
  solo?: { yearsOfExperience: number | null } | null;
}

export function StatsSection({ doctorCount, appointmentCount, solo = null }: Props) {
  const first = !solo
    ? [{ icon: Users, value: `${doctorCount}+`, label: "طبيب متخصص" }]
    : solo.yearsOfExperience != null
      ? [{ icon: Award, value: `${solo.yearsOfExperience}+`, label: "سنة خبرة" }]
      : [];
  const stats = [
    ...first,
    { icon: CheckCircle, value: `${appointmentCount}+`, label: "موعد مكتمل" },
    { icon: Clock3, value: "24/7", label: "حجز إلكتروني" },
    { icon: Smile, value: "98%", label: "رضا المرضى" },
  ];

  return (
    <section className="border-b border-white/10 bg-primary py-14">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`grid grid-cols-2 gap-px overflow-hidden rounded-[18px] border border-white/10 bg-white/10 ${
            stats.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex items-center gap-4 bg-primary px-5 py-6">
                <div className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] border border-white/10 bg-white/[0.06]">
                  <Icon className="h-5 w-5 text-accent" />
                </div>
                <div className="min-w-0">
                  <div className="font-heading text-2xl font-bold tabular-nums text-white">
                    {stat.value}
                  </div>
                  <div className="font-sans text-xs text-white/70">{stat.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
