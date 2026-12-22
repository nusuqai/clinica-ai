"use client";

import { MapPin, MessageCircle, Phone as PhoneIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { t, type SiteBranch } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { useCalm } from "../motion";
import { Phone, SiteButton, WORDS, rise } from "../parts";
import { useSite } from "../site-root";
import {
  Photo,
  SECTION_DEFAULTS,
  Section,
  SectionHead,
  sectionFields,
  type SectionConfig,
} from "./shared";

interface Config extends SectionConfig {
  layout: "picker" | "cards" | "showcase";
  /** Every photo of a branch, taking turns, or only its first. */
  photos: "all" | "one";
  image: string | null;
  showHours: boolean;
}

/** How long each photo stays before the next one fades in. */
const PHOTO_MS = 5000;

/** A branch's photos in order; older records carry a single one. */
const photosOf = (b: SiteBranch) => (b.images?.length ? b.images : b.imageUrl ? [b.imageUrl] : []);

/**
 * A branch's photos in one frame. With several, they fade into one another on
 * their own, wait under the pointer or keyboard focus, and can be swiped or
 * picked by their dots. Nothing moves when the visitor or the site asks for calm.
 */
function BranchPhotos({
  photos,
  name,
  className,
}: {
  photos: string[];
  /** The branch's name, for the photos' description; empty for a stand-in. */
  name: string;
  className?: string;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const calm = useCalm();
  const [at, setAt] = useState(0);
  /** The furthest photo reached: later ones load only when their turn comes. */
  const [reach, setReach] = useState(0);
  const [held, setHeld] = useState(false);
  const swipe = useRef<number | null>(null);
  const count = photos.length;
  const many = count > 1;

  const go = (i: number) => {
    const next = (i + count) % count;
    setAt(next);
    setReach((r) => Math.max(r, next));
  };

  useEffect(() => {
    if (!many || calm || held) return;
    const timer = setInterval(() => {
      setAt((i) => {
        const next = (i + 1) % count;
        setReach((r) => Math.max(r, next));
        return next;
      });
    }, PHOTO_MS);
    return () => clearInterval(timer);
  }, [many, calm, held, count]);

  if (!many)
    return (
      <div className={cn("relative", className)}>
        {count === 1 && <Photo src={photos[0]} alt={name} className="absolute inset-0" />}
      </div>
    );

  return (
    <div
      role="group"
      aria-roledescription={ar ? "صور متتابعة" : "carousel"}
      aria-label={name ? (ar ? `صور فرع ${name}` : `Photos of the ${name} branch`) : undefined}
      className={cn("relative touch-pan-y overflow-hidden", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      onPointerDown={(e) => (swipe.current = e.clientX)}
      onPointerUp={(e) => {
        if (swipe.current === null) return;
        const moved = e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(moved) < 40) return;
        // A swipe toward the end of the line brings the previous photo back.
        const towardEnd = ar ? moved < 0 : moved > 0;
        go(at + (towardEnd ? -1 : 1));
      }}
    >
      {photos.map(
        (src, i) =>
          i <= reach + 1 && (
            <div
              key={src}
              aria-hidden={i !== at}
              className={cn(
                "absolute inset-0 transition-opacity ease-out [transition-duration:var(--motion-slow)]",
                i === at ? "opacity-100" : "opacity-0"
              )}
            >
              <Photo src={src} alt={i === at ? name : ""} />
            </div>
          )
      )}
      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        <div className="flex rounded-full bg-foreground/45 px-1.5 backdrop-blur-sm">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={ar ? `الصورة ${i + 1} من ${count}` : `Photo ${i + 1} of ${count}`}
              aria-current={i === at || undefined}
              onClick={() => go(i)}
              className="group flex h-7 items-center px-1 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "block h-1.5 rounded-full bg-background transition-[width,opacity] [transition-duration:var(--motion-fast)] group-focus-visible:ring-2 group-focus-visible:ring-background group-focus-visible:ring-offset-1 group-focus-visible:ring-offset-foreground",
                  i === at ? "w-5 opacity-100" : "w-1.5 opacity-60 group-hover:opacity-90"
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function BranchesContact({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const [picked, setPicked] = useState(0);
  const at = Math.min(picked, data.branches.length - 1);
  const single = data.branches.length === 1;
  const photographed = data.branches.some((b) => photosOf(b).length > 0);
  const own = (b: SiteBranch) => {
    const list = photosOf(b);
    return c.photos === "one" ? list.slice(0, 1) : list;
  };
  /**
   * A branch's photos, or the section's shared picture standing in: always in
   * the picker's frame, and in the cards only to stand in line with photographed ones.
   */
  const photosFor = (b: SiteBranch, standIn: boolean) => {
    const list = own(b);
    return list.length || !standIn || !c.image ? list : [c.image];
  };
  const nameIf = (b: SiteBranch) => (own(b).length ? t(b.name, locale) : "");

  const details = (b: SiteBranch) => (
    <div className="space-y-4">
      <p className="flex gap-3">
        <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
        {t(b.address, locale)}
      </p>
      {b.phone && (
        <p className="flex gap-3">
          <PhoneIcon aria-hidden className="mt-1 size-5 shrink-0 text-brand-ink" />
          <Phone number={b.phone} className="font-bold text-heading" />
        </p>
      )}
      {c.showHours && b.hours.length > 0 && (
        <dl className="border-t border-border">
          {b.hours.map((h, i) => (
            <div key={i} className="flex justify-between gap-4 border-b border-border py-2.5">
              <dt>{t(h.days, locale)}</dt>
              <dd className="font-bold text-heading">{t(h.time, locale)}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap gap-2 pt-2">
        <SiteButton href={b.mapsUrl} radius={c.radius * 0.7}>
          {WORDS.directions[locale]}
        </SiteButton>
        <SiteButton
          href={`whatsapp:${locale === "ar" ? `مرحبًا، أريد الحجز في فرع ${t(b.name, locale)}.` : `Hello, I would like to book at the ${t(b.name, locale)} branch.`}`}
          look="outline"
          radius={c.radius * 0.7}
        >
          <MessageCircle aria-hidden className="size-5" />
          {WORDS.whatsapp[locale]}
        </SiteButton>
      </div>
    </div>
  );

  const layout = c.layout === "picker" && single ? "cards" : c.layout;
  const shown = data.branches[at];
  const shownPhotos = shown ? photosFor(shown, true) : [];

  return (
    <Section id="branches" config={c}>
      <SectionHead config={c} />
      {layout === "showcase" ? (
        // The photos lead: one wide row per branch, sides taking turns.
        <ul className="space-y-6 lg:space-y-10">
          {data.branches.map((b, i) => {
            const list = photosFor(b, photographed);
            return (
              <li
                key={b.id}
                className={cn(
                  "site-rise overflow-hidden border border-border bg-surface",
                  list.length > 0 && "grid lg:grid-cols-[1.35fr_1fr]"
                )}
                style={{ ...rise(i), borderRadius: c.radius * 1.2 }}
              >
                {list.length > 0 && (
                  <BranchPhotos
                    photos={list}
                    name={nameIf(b)}
                    className={cn(
                      "aspect-[4/3] lg:aspect-auto lg:min-h-96",
                      i % 2 === 1 && "lg:order-last"
                    )}
                  />
                )}
                <div className="flex flex-col justify-center p-6 lg:p-10">
                  <h3 className="site-heading mb-5 text-[length:var(--step-3)] text-heading">
                    {t(b.name, locale)}
                  </h3>
                  {details(b)}
                </div>
              </li>
            );
          })}
        </ul>
      ) : layout === "cards" ? (
        <ul
          className={cn(
            "grid gap-5",
            !single && "md:grid-cols-2 lg:grid-cols-3",
            single && "max-w-xl"
          )}
        >
          {data.branches.map((b, i) => {
            const list = photosFor(b, photographed);
            return (
              <li
                key={b.id}
                className="site-rise overflow-hidden border border-border bg-surface"
                style={{ ...rise(i), borderRadius: c.radius }}
              >
                {list.length > 0 && (
                  <BranchPhotos photos={list} name={nameIf(b)} className="aspect-[3/2]" />
                )}
                <div className="p-6 lg:p-8">
                  <h3 className="site-heading mb-4 text-[length:var(--step-2)] text-heading">
                    {t(b.name, locale)}
                  </h3>
                  {details(b)}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="site-rise grid gap-6 lg:grid-cols-[1fr_1.7fr]" style={rise(1)}>
          <ul className="flex flex-col gap-2.5">
            {data.branches.map((b, i) => (
              <li key={b.id}>
                <button
                  type="button"
                  aria-pressed={i === at}
                  onClick={() => setPicked(i)}
                  className={cn(
                    "site-heading min-h-16 w-full border px-5 text-start text-[length:var(--step-1)] transition-colors [transition-duration:var(--motion-fast)]",
                    i === at
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-heading hover:bg-secondary"
                  )}
                  style={{ borderRadius: c.radius }}
                >
                  {t(b.name, locale)}
                </button>
              </li>
            ))}
          </ul>
          <div
            className={cn(
              "overflow-hidden border border-border bg-surface",
              shownPhotos.length > 0 && "grid md:grid-cols-2"
            )}
            style={{ borderRadius: c.radius * 1.2 }}
          >
            {shownPhotos.length > 0 && (
              // A new branch starts again from its own first photo.
              <BranchPhotos
                key={shown.id}
                photos={shownPhotos}
                name={nameIf(shown)}
                className="site-fade h-52 md:h-auto md:min-h-80"
              />
            )}
            <div key={at} aria-live="polite" className="site-fade p-6 lg:p-9">
              <h3 className="site-heading mb-4 text-[length:var(--step-3)] text-heading">
                {t(shown.name, locale)}
              </h3>
              {details(shown)}
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

export const branchesContact = defineDesign<Config>({
  id: "contact-branches",
  name: "الفروع والمواعيد",
  description:
    "عنوان كل فرع وهاتفه ومواعيده وزر للخريطة وواتساب يذكر اسم الفرع، مع صور الفرع تتبدل تلقائيًا أو صورة واحدة. القسم الأساسي في صفحة التواصل.",
  needs: "branches",
  uses: ["branches"],
  Component: BranchesContact,
  defaults: {
    ...SECTION_DEFAULTS,
    heading: { ar: "أقرب فرع إليك", en: "Your nearest branch" },
    layout: "picker",
    photos: "all",
    image: "/landing/hero-suite.jpg",
    showHours: true,
  },
  variants: [
    { id: "picker", name: "اختر الفرع", config: {} },
    {
      id: "cards",
      name: "بطاقة لكل فرع",
      config: { layout: "cards", background: { type: "tone", tone: "muted" } },
    },
    {
      id: "showcase",
      name: "صور كل فرع",
      config: { layout: "showcase" },
    },
  ],
  fields: sectionFields<Config>([
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "picker", label: "اختر الفرع" },
        { value: "cards", label: "بطاقة لكل فرع" },
        { value: "showcase", label: "صور كل فرع" },
      ],
    },
    {
      type: "select",
      key: "photos",
      label: "صور الفرع",
      description: "الصور من شاشة محتوى العيادة. الصورة الواحدة هي الغلاف.",
      group: "content",
      options: [
        { value: "all", label: "كل الصور تتبدل تلقائيًا" },
        { value: "one", label: "صورة واحدة" },
      ],
    },
    {
      type: "image",
      key: "image",
      label: "صورة الفرع الذي ليس له صورة",
      description: "تظهر مكان صور الفرع حين لا يكون له صور.",
      group: "content",
    },
    { type: "boolean", key: "showHours", label: "مواعيد العمل", group: "content" },
  ]),
});
