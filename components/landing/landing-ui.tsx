import { cn } from "@/lib/utils";

// Shared layout pieces of the public clinic landing: the page container, the
// alternating section bands, the section intro (kicker + title + side note)
// and the segmented filter control. Colors are the app's own tokens only.

export const LANDING_CONTAINER = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

/** Section bands alternate the canvas tone and white, each closed by a hairline. */
export const BAND_CANVAS = "border-b border-border bg-background py-16 lg:py-[68px]";
export const BAND_WHITE = "border-b border-border bg-surface py-16 lg:py-[68px]";

/** Segmented filter group (wraps a ToggleGroup) and its items. */
export const SEGMENTED_GROUP =
  "flex flex-wrap justify-start gap-1.5 rounded-2xl border border-border bg-surface p-1.5";
export const SEGMENTED_ITEM =
  "h-auto min-w-0 rounded-xl px-3.5 py-2 text-[13px] text-text/60 hover:bg-background hover:text-text data-[state=on]:font-semibold data-[state=on]:hover:bg-primary data-[state=on]:hover:text-white";

/** Shared card shell: white, hairline border, soft long shadow, accent border on hover. */
export const CARD_SHELL =
  "flex h-full flex-col overflow-hidden rounded-[18px] border border-border bg-surface shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] transition-[border-color,box-shadow] duration-200 hover:border-accent/50 hover:shadow-[0_20px_40px_-20px_rgb(var(--brand-primary)/0.25)]";

/** Card footer strip: canvas tone, price on one side, actions on the other. */
export const CARD_FOOTER =
  "flex items-center justify-between gap-3 border-t border-border bg-background px-[22px] py-4";

export const pad2 = (n: number) => String(n).padStart(2, "0");

interface SectionIntroProps {
  /** Section number in the page sequence (01, 02…); omitted for unnumbered sections. */
  index?: number;
  kicker: string;
  title: string;
  description?: string;
  className?: string;
}

/**
 * Section header: a small kicker row (number, rule, label) over the title on
 * the start side, and the description on the end side on wide screens.
 */
export function SectionIntro({ index, kicker, title, description, className }: SectionIntroProps) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col justify-between gap-4 border-b border-border pb-6 lg:flex-row lg:items-end",
        className
      )}
    >
      <div>
        <div className="mb-2.5 flex items-center gap-2.5 font-sans text-xs font-semibold text-text/60">
          {index != null && (
            <span className="font-heading tabular-nums text-accent">{pad2(index)}</span>
          )}
          <span aria-hidden="true" className="inline-block h-px w-5 bg-accent/50" />
          <span>{kicker}</span>
        </div>
        <h2 className="text-balance font-heading text-[26px] font-semibold leading-tight text-heading sm:text-[32px]">
          {title}
        </h2>
      </div>
      {description && (
        <p className="max-w-md font-sans text-[15px] leading-relaxed text-text/60">{description}</p>
      )}
    </div>
  );
}

/** Deck on the start side, summary card on the end side (stacked on mobile). */
export const SHOWCASE_GRID = "grid items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-10";

/** Standalone filter chip (no shared group frame), for long category lists. */
export const CHIP_BORDER = "border border-border bg-surface data-[state=on]:border-primary";

/**
 * Photo for a doctor card: their own avatar when set, otherwise a placeholder
 * portrait matching their sex; null (initials) when neither is known.
 */
export function doctorPhoto(
  sex: "MALE" | "FEMALE" | null | undefined,
  avatarUrl?: string | null
): string | null {
  if (avatarUrl) return avatarUrl;
  if (sex === "MALE") return "/landing/doctor-male.jpg";
  if (sex === "FEMALE") return "/landing/doctor-female.jpg";
  return null;
}

/** Background picture of the dark summary cards. */
export const SUMMARY_BG = "/landing/summary-bg.jpg";

/** Clinic photo at the top of the hero's quick-links panel. */
export const HERO_PHOTO = "/landing/hero-suite.jpg";
