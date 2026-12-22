"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { Field, LinkItem } from "@/lib/website/fields";
import { t, type Background, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { BUTTON_LOOKS, WORDS, useBackground, type ButtonLook } from "../parts";
import { useSite, A } from "../site-root";

/** Options every header has. */
export interface HeaderConfig {
  links: LinkItem[];
  showCta: boolean;
  ctaLabel: L10n;
  ctaHref: string;
  showPhone: boolean;
  showLocale: boolean;
  showAccount: boolean;
  showName: boolean;
  sticky: boolean;
  background: Background;
  ctaLook: ButtonLook;
  ctaColor: string | null;
  maxWidth: number;
  height: number;
  logoSize: number;
  navSize: number;
  navGap: number;
  radius: number;
}

export const HEADER_DEFAULTS: HeaderConfig = {
  links: [
    { label: { ar: "الرئيسية", en: "Home" }, href: "#" },
    { label: { ar: "الأطباء", en: "Doctors" }, href: "#doctors" },
    { label: { ar: "الخدمات", en: "Services" }, href: "#services" },
    { label: { ar: "الباقات", en: "Packages" }, href: "#packages" },
    { label: { ar: "الفروع", en: "Branches" }, href: "#branches" },
    { label: { ar: "تواصل معنا", en: "Contact" }, href: "#contact" },
  ],
  showCta: true,
  ctaLabel: { ar: "احجز موعدك", en: "Book a visit" },
  ctaHref: "#book",
  showPhone: true,
  showLocale: true,
  showAccount: true,
  showName: true,
  sticky: true,
  background: { type: "tone", tone: "surface" },
  ctaLook: "solid",
  ctaColor: null,
  maxWidth: 1240,
  height: 76,
  logoSize: 42,
  navSize: 16,
  navGap: 28,
  radius: 12,
};

/** A menu item for the open page. On a one-page site "#" is the home item. */
/**
 * The space between menu links. On the narrowest screens that show the whole
 * menu (1024px) it gives way first, so every link fits; by about 1100px it is
 * the clinic's own value again.
 */
export const navGapCss = (gap: number) => `min(${gap}px, calc(12px + (100vw - 1024px) / 4))`;

export const isCurrent = (href: string, path: string) =>
  href === path || (path === "/" && href === "#");

type HeaderField = Field & { key: keyof HeaderConfig };

const px = (
  key: keyof HeaderConfig,
  label: string,
  group: "layout" | "style",
  min: number,
  max: number,
  step = 1
): HeaderField => ({
  type: "number",
  key,
  label,
  group,
  min,
  max,
  step,
  unit: "px",
  advanced: true,
});

const HEADER_FIELDS: HeaderField[] = [
  { type: "links", key: "links", label: "روابط القائمة", group: "content", max: 8 },
  { type: "boolean", key: "showCta", label: "زر الحجز", group: "content" },
  {
    type: "text",
    key: "ctaLabel",
    label: "نص زر الحجز",
    group: "content",
    when: { key: "showCta", in: [true] },
  },
  {
    type: "link",
    key: "ctaHref",
    label: "وجهة زر الحجز",
    description: "أين يذهب الزائر عند الضغط على الزر.",
    group: "content",
    when: { key: "showCta", in: [true] },
  },
  { type: "boolean", key: "showPhone", label: "رقم الهاتف", group: "content" },
  { type: "boolean", key: "showLocale", label: "مبدّل اللغة", group: "content" },
  { type: "boolean", key: "showAccount", label: "رابط تسجيل الدخول", group: "content" },
  {
    type: "boolean",
    key: "showName",
    label: "اسم العيادة بجوار الشعار",
    description: "أخفِه إذا كان الشعار نفسه يحمل الاسم.",
    group: "content",
  },
  { type: "boolean", key: "sticky", label: "يبقى ظاهرًا أثناء التمرير", group: "layout" },
  px("maxWidth", "أقصى عرض للمحتوى", "layout", 960, 1600, 10),
  px("height", "الارتفاع", "layout", 56, 128),
  px("navGap", "المسافة بين الروابط", "layout", 0, 56),
  { type: "background", key: "background", label: "الخلفية", group: "style" },
  {
    type: "select",
    key: "ctaLook",
    label: "شكل زر الحجز",
    group: "style",
    options: BUTTON_LOOKS,
    when: { key: "showCta", in: [true] },
  },
  {
    type: "color",
    key: "ctaColor",
    label: "لون زر الحجز",
    group: "style",
    advanced: true,
    when: { key: "ctaLook", in: ["solid"] },
  },
  px("logoSize", "حجم الشعار", "style", 28, 80),
  px("navSize", "حجم خط الروابط", "style", 13, 22),
  px("radius", "استدارة الزوايا", "style", 0, 40),
];

/** The shared list with this header's own options added. */
export const headerFields = <C extends HeaderConfig>(own: (Field & { key: keyof C & string })[]) =>
  [...HEADER_FIELDS, ...own] as (Field & { key: keyof C & string })[];

export function IconButton({
  label,
  className,
  children,
  ...props
}: ComponentPropsWithRef<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Phone menu in a dialog: from the side, or covering the screen. */
export function MenuDialog({
  trigger,
  variant,
  background,
  header,
  children,
}: {
  /** Opens it. Without one: an icon, on phones only. */
  trigger?: ReactNode;
  variant: "side" | "full";
  background: Background;
  header: ReactNode;
  children: ReactNode;
}) {
  const { locale, portal } = useSite();
  const band = useBackground(background);
  return (
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        {trigger ?? (
          <IconButton label={WORDS.menu[locale]} className="lg:hidden">
            <Menu className="size-6" />
          </IconButton>
        )}
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal container={portal}>
        {variant === "side" && (
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        )}
        <DialogPrimitive.Content
          aria-describedby={undefined}
          {...band}
          className={cn(
            "fixed inset-y-0 z-50 flex flex-col overflow-y-auto duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out",
            variant === "side"
              ? "start-0 w-[86%] max-w-sm ltr:data-[state=closed]:slide-out-to-left ltr:data-[state=open]:slide-in-from-left rtl:data-[state=closed]:slide-out-to-right rtl:data-[state=open]:slide-in-from-right"
              : "inset-x-0 data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          )}
        >
          <DialogPrimitive.Title className="sr-only">{WORDS.menu[locale]}</DialogPrimitive.Title>
          <div className="flex items-center justify-between gap-3 p-4">
            {header}
            <DialogPrimitive.Close asChild>
              <IconButton label={WORDS.close[locale]}>
                <X className="size-6" />
              </IconButton>
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** A link that also closes the phone menu it sits in. */
export function MenuLink({ link, className }: { link: LinkItem; className?: string }) {
  const { locale } = useSite();
  return (
    <DialogPrimitive.Close asChild>
      <A href={link.href} className={className}>
        {t(link.label, locale)}
      </A>
    </DialogPrimitive.Close>
  );
}
