"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  Baby,
  Bone,
  Ear,
  Eye,
  HeartPulse,
  Smile,
  Sparkles,
  Stethoscope,
  Moon,
  Sun,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { actionVars, backgroundProps } from "@/lib/website/colors";
import { t, type Background, type SiteData } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { resolveHref } from "@/lib/website/links";
import { CHANNEL_ICONS } from "./channel-icons";
import { useSite, useSiteData, A, SCHEME_KEY } from "./site-root";

/** Small interface words the components own; everything else is config or data. */
export const WORDS = {
  menu: { ar: "القائمة", en: "Menu" },
  close: { ar: "إغلاق", en: "Close" },
  account: { ar: "تسجيل الدخول", en: "Sign in" },
  myAccount: { ar: "حسابي", en: "My account" },
  call: { ar: "اتصال", en: "Call" },
  whatsapp: { ar: "واتساب", en: "WhatsApp" },
  directions: { ar: "افتح الموقع على الخريطة", en: "Open in maps" },
  hours: { ar: "مواعيد العمل", en: "Opening hours" },
  contact: { ar: "تواصل معنا", en: "Contact" },
  branches: { ar: "الفروع", en: "Branches" },
  otherLocale: { ar: "English", en: "العربية" },
  dark: { ar: "الوضع الداكن", en: "Dark mode" },
  nav: { ar: "أقسام الموقع", en: "Site sections" },
  rights: { ar: "جميع الحقوق محفوظة", en: "All rights reserved" },
};

const SPECIALTY_ICONS: Record<string, LucideIcon> = {
  smile: Smile,
  sparkles: Sparkles,
  eye: Eye,
  baby: Baby,
  bone: Bone,
  heart: HeartPulse,
  ear: Ear,
};
export const specialtyIcon = (key: string) => SPECIALTY_ICONS[key] ?? Stethoscope;

export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, "")}`;
export const waHref = (number: string) => `https://wa.me/${number}`;

/** Paints a background and re-colours everything inside it. */
export function useBackground(background: Background) {
  const { palette } = useSite();
  return backgroundProps(background, palette) as { "data-tone"?: string; style?: CSSProperties };
}

/** Centred content column with an exact width. */
export function Container({
  maxWidth,
  className,
  children,
}: {
  maxWidth: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full px-5 md:px-8", className)} style={{ maxWidth }}>
      {children}
    </div>
  );
}

export function SiteLogo({
  data,
  size,
  showName = true,
  className,
}: {
  data: SiteData;
  size: number;
  showName?: boolean;
  className?: string;
}) {
  const { locale, scheme, brand } = useSite();
  const name = t(data.name, locale);
  // The letter people recognise: the clinic's own name, not "مركز" / "عيادة".
  const words = name.split(" ");
  const letter = (words.length > 1 && locale === "ar" ? words[1] : words[0])[0];
  const { logo } = brand;
  const darkLogo = brand.logoDark;
  const mark = (src: string | null | undefined, only?: string) =>
    src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        style={{ height: size }}
        className={cn("w-auto object-contain", only)}
      />
    ) : (
      <span
        aria-hidden
        className={cn(
          "site-heading flex shrink-0 items-center justify-center bg-primary text-primary-foreground",
          only
        )}
        style={{ width: size, height: size, borderRadius: size * 0.28, fontSize: size * 0.5 }}
      >
        {letter}
      </span>
    );
  return (
    <A href="#" aria-label={name} className={cn("flex min-w-0 items-center gap-3", className)}>
      {scheme === "auto" && darkLogo ? (
        // A published site with both: CSS shows the one for the visitor's mode.
        <>
          {mark(logo, "site-light-only")}
          {mark(darkLogo, "site-dark-only")}
        </>
      ) : (
        mark(scheme === "dark" && darkLogo ? darkLogo : logo)
      )}
      {showName && (
        <span className="site-heading truncate py-1.5 text-[length:var(--step-1)] text-heading">
          {name}
        </span>
      )}
    </A>
  );
}

/**
 * Ids for a tab and its panel. Radix makes them from the component's place in
 * the tree, which differs between the server and the browser on a live page.
 */
export const tabIds = (name: string, value: string) => {
  const tab = `${name}-tab-${value}`;
  const panel = `${name}-panel-${value}`;
  return {
    trigger: { id: tab, "aria-controls": panel },
    panel: { id: panel, "aria-labelledby": tab },
  };
};

export type ButtonLook = "solid" | "gradient" | "outline" | "soft";

export const BUTTON_LOOKS = [
  { value: "solid", label: "ممتلئ" },
  { value: "gradient", label: "متدرج" },
  { value: "outline", label: "بإطار" },
  { value: "soft", label: "خفيف" },
];

const LOOK_CLASS: Record<ButtonLook, string> = {
  solid: "bg-primary text-primary-foreground hover:bg-primary/90",
  gradient:
    "bg-[image:var(--gradient-brand)] text-[hsl(var(--gradient-brand-ink))] hover:brightness-110",
  outline: "border border-current text-brand-ink hover:bg-secondary",
  soft: "bg-secondary text-heading hover:bg-border",
};

/**
 * True inside a custom section, where a component leaves its own band,
 * width and outer spacing to the section around it.
 */
export const EmbedContext = createContext(false);
export const useEmbedded = () => useContext(EmbedContext);

export function SiteButton({
  href = "#",
  look = "solid",
  color = null,
  radius,
  size = "md",
  className,
  children,
}: {
  href?: string;
  look?: ButtonLook;
  /** Exact colour; null follows the palette. Applies to the solid look. */
  color?: string | null;
  radius: number;
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
}) {
  const data = useSiteData();
  const to = resolveHref(href, data);
  if (to === null) return null;
  return (
    <A
      href={to}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-bold",
        "transition-[background-color,filter,transform] [transition-duration:var(--motion-fast)] active:scale-[0.97]",
        size === "lg" ? "min-h-14 px-8 text-[length:var(--step-1)]" : "min-h-11 px-5",
        LOOK_CLASS[look],
        className
      )}
      style={{ ...(look === "solid" ? actionVars(color) : undefined), borderRadius: radius }}
    >
      {children}
    </A>
  );
}

export function SocialLinks({ data, className }: { data: SiteData; className?: string }) {
  if (!data.socials.length) return null;
  return (
    <ul className={cn("flex items-center gap-1", className)}>
      {data.socials.map(({ platform, url }) => {
        const Icon = CHANNEL_ICONS[platform];
        return (
          <li key={platform}>
            <A
              href={url}
              aria-label={platform}
              className="flex size-10 items-center justify-center rounded-full text-text/75 transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary hover:text-brand-ink"
            >
              <Icon className="size-[18px]" />
            </A>
          </li>
        );
      })}
    </ul>
  );
}

/** To the patient's account. An icon in a bar, with its name in a menu. */
export function AccountLink({ icon = false, className }: { icon?: boolean; className?: string }) {
  const { locale, live } = useSite();
  const label = WORDS[live?.user ? "myAccount" : "account"][locale];
  return (
    <A
      href={live?.user ? "/account" : "/login"}
      aria-label={icon ? label : undefined}
      title={icon ? label : undefined}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-2 transition-colors [transition-duration:var(--motion-fast)] hover:text-brand-ink",
        icon && "w-11 justify-center rounded-full text-heading hover:bg-secondary",
        className
      )}
    >
      <UserRound aria-hidden className="size-5" />
      {!icon && label}
    </A>
  );
}

export function LocaleLink({ className }: { className?: string }) {
  const { locale, live } = useSite();
  // Websites are published in Arabic only for now.
  if (live) return null;
  return (
    <A
      href="#"
      data-locale-switch
      lang={locale === "ar" ? "en" : "ar"}
      className={cn(
        "inline-flex min-h-10 items-center transition-colors hover:text-brand-ink",
        className
      )}
    >
      {WORDS.otherLocale[locale]}
    </A>
  );
}

/**
 * Light / dark switch, on sites with dark mode. The visitor's choice is
 * remembered by their browser; until they choose, their device decides.
 */
export function SchemeToggle({ className }: { className?: string }) {
  const { locale, scheme, darkMode } = useSite();
  if (!darkMode.enabled) return null;
  const flip = (e: MouseEvent<HTMLButtonElement>) => {
    // In the studio the editor's own switch decides (the preview passes this on).
    const root = e.currentTarget.closest<HTMLElement>("[data-site]");
    if (scheme !== "auto" || !root) return;
    const now =
      root.dataset.scheme ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = now === "dark" ? "light" : "dark";
    root.dataset.scheme = next;
    try {
      localStorage.setItem(SCHEME_KEY, next);
    } catch {}
  };
  // The icon shows where a press goes: a moon while light. On a published site CSS picks it.
  const icon = (now: "light" | "dark") =>
    now === "light" ? (
      <Moon aria-hidden className={cn("size-5", scheme === "auto" && "site-light-only")} />
    ) : (
      <Sun aria-hidden className={cn("size-5", scheme === "auto" && "site-dark-only")} />
    );
  return (
    <button
      type="button"
      data-scheme-switch
      onClick={flip}
      aria-label={WORDS.dark[locale]}
      title={WORDS.dark[locale]}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary hover:text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      {scheme === "auto" ? (
        <>
          {icon("light")}
          {icon("dark")}
        </>
      ) : (
        icon(scheme)
      )}
    </button>
  );
}

/** Phone number: always left-to-right, figures aligned. */
export function Phone({ number, className }: { number: string; className?: string }) {
  if (!number) return null;
  return (
    <A
      href={telHref(number)}
      dir="ltr"
      className={cn(
        "whitespace-nowrap tabular-nums transition-colors hover:text-brand-ink",
        className
      )}
    >
      {number}
    </A>
  );
}

/** Marks a section once it has been seen, for the "rich" entrance in site.css. */
export function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, "data-in-view": inView };
}

/** Position in the entrance order. */
export const rise = (i: number) => ({ "--i": i }) as CSSProperties;
