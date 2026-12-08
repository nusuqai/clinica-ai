import type { LucideIcon } from "lucide-react";

interface SummaryCardProps {
  icon: LucideIcon;
  chip: string;
  /** Short count line in the top corner, e.g. "9 أطباء". */
  countLabel?: string;
  title: string;
  description?: string;
  stats: { value: string; label: string }[];
  /** The card currently in front of the deck beside it. */
  current?: { label: string; name: string; index: number; total: number } | null;
  /** Background picture, toned to the card's navy (luminosity blend + shade). */
  image?: string;
}

/**
 * The dark summary card beside each card deck: what is being browsed, three
 * figures about it, and which card is in front (with a progress bar).
 */
export function SummaryCard({
  icon: Icon,
  chip,
  countLabel,
  title,
  description,
  stats,
  current,
  image,
}: SummaryCardProps) {
  const pct = current && current.total > 0 ? ((current.index + 1) / current.total) * 100 : 0;
  return (
    <div className="group relative isolate flex flex-col justify-between gap-7 overflow-hidden rounded-[26px] border border-accent/20 bg-primary p-[22px] text-white shadow-[0_34px_70px_-30px_rgb(var(--brand-primary)/0.6),0_14px_34px_-18px_rgb(var(--brand-accent)/0.35)] sm:min-h-[440px] sm:p-[26px]">
      {/* Glow + shade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -top-24 -z-10 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.38),transparent_68%)] blur-md"
      />
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- decorative, static asset
        <img
          src={image}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-0 -z-30 h-full w-full object-cover opacity-50 mix-blend-luminosity transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(to_top,rgb(var(--brand-primary)/0.97)_28%,rgb(var(--brand-primary)/0.72)_62%,rgb(var(--brand-primary)/0.35)_100%)]"
      />

      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1.5 pe-3.5 ps-2.5 font-sans text-xs font-semibold text-white">
            <Icon className="h-4 w-4 text-accent" />
            {chip}
          </span>
          {countLabel && (
            <span className="font-sans text-[13px] font-semibold tabular-nums text-accent">
              {countLabel}
            </span>
          )}
        </div>
        <h3 className="mt-6 text-balance font-heading text-2xl font-bold leading-snug text-white sm:text-[28px]">
          {title}
        </h3>
        <div className="my-3.5 h-[3px] w-[54px] rounded-full bg-gradient-to-l from-accent/50 to-accent" />
        {description && (
          <p className="font-sans text-[14.5px] leading-[1.9] text-white/80">{description}</p>
        )}
      </div>

      <div className="flex flex-col gap-[18px]">
        <div className="grid grid-cols-3 gap-2.5">
          {stats.map((st) => (
            <div
              key={st.label}
              className="rounded-2xl border border-white/15 bg-white/[0.07] px-2.5 py-3 text-center"
            >
              <div className="truncate font-heading text-[17px] font-bold tabular-nums leading-tight text-white">
                {st.value}
              </div>
              <div className="mt-1 truncate font-sans text-[11px] text-white/65">{st.label}</div>
            </div>
          ))}
        </div>

        {current && (
          <div className="border-t border-white/15 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-sans text-[11px] font-semibold text-white/55">
                  {current.label}
                </div>
                <div className="mt-0.5 truncate font-heading text-sm font-semibold text-white">
                  {current.name}
                </div>
              </div>
              <div
                dir="ltr"
                className="shrink-0 font-heading text-sm font-bold tabular-nums text-accent"
              >
                {current.index + 1} / {current.total}
              </div>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/15">
              <i
                className="block h-full rounded-full bg-gradient-to-l from-accent/60 to-accent transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
