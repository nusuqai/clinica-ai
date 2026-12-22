"use client";

import { MessageCircleMore, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CHANNELS, channelHref, newChannel, type Channel } from "@/lib/website/channels";
import { actionVars } from "@/lib/website/colors";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { CHANNEL_ICONS } from "../channel-icons";
import { defineDesign, type SectionProps } from "../define";
import { useSite, A } from "../site-root";

interface Config {
  channels: Channel[];
  layout: "stack" | "menu" | "tab" | "bar";
  labels: "hover" | "always" | "none";
  menuLabel: L10n;
  bubble: L10n;
  side: "start" | "end";
  devices: "all" | "phone" | "desktop";
  appear: "always" | "scroll";
  colors: "apps" | "brand" | "surface";
  shape: "circle" | "rounded" | "square";
  size: number;
  gap: number;
  offsetSide: number;
  offsetBottom: number;
  pulse: boolean;
}

const RADIUS = { circle: 999, rounded: 16, square: 4 };
const DEVICES = { all: "", phone: "lg:hidden", desktop: "max-lg:hidden" };
const LIFT = "shadow-[0_2px_6px_rgb(0_0_0/0.14),0_8px_24px_-6px_rgb(0_0_0/0.28)]";

/** True once the visitor has scrolled a little way down. */
function useShown(appear: Config["appear"]) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (appear === "always") return;
    const check = () => setScrolled(window.scrollY > 320);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [appear]);
  return appear === "always" || scrolled;
}

const newTab = (href: string) =>
  /^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {};

function FloatingButtons({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const shown = useShown(c.appear);
  const [open, setOpen] = useState(false);
  /** The greeting the visitor closed; a new text shows again. */
  const [closed, setClosed] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);

  // A button with nowhere to go is left out, never shown broken.
  const buttons = c.channels.flatMap((channel) => {
    const href = channelHref(channel, data, locale);
    const name = t(channel.label, locale) || t(CHANNELS[channel.type].name, locale);
    return href ? [{ type: channel.type, href, name, Icon: CHANNEL_ICONS[channel.type] }] : [];
  });
  type Button = (typeof buttons)[number];
  if (!buttons.length) return null;

  const paint = (type: Channel["type"]) =>
    c.colors === "surface"
      ? { className: "bg-surface text-brand-ink hover:bg-secondary", style: undefined }
      : {
          className: "bg-primary text-primary-foreground hover:brightness-110",
          style: c.colors === "apps" ? actionVars(CHANNELS[type].color) : undefined,
        };
  const round = RADIUS[c.shape];
  const iconSize = { width: c.size * 0.44, height: c.size * 0.44 };
  const label = ar ? "تواصل سريع" : "Quick contact";
  const start = c.side === "start";
  const hiding = cn(
    "transition-[opacity,visibility] [transition-duration:var(--motion-slow)]",
    !shown && "invisible opacity-0"
  );

  // ── A bar: across the bottom of a phone, a centred pill on a screen ──
  if (c.layout === "bar")
    return (
      <nav
        aria-label={label}
        data-floating-bar={c.devices === "desktop" ? undefined : ""}
        className={cn(
          "pointer-events-none fixed inset-x-0 bottom-0 z-40 lg:bottom-[var(--y)] lg:flex lg:justify-center",
          DEVICES[c.devices],
          hiding
        )}
        style={{ "--y": `${c.offsetBottom}px` } as CSSProperties}
      >
        <ul
          className={cn(
            "flex gap-1 overflow-x-auto border-t border-border bg-surface p-1.5 lg:rounded-[var(--r)] lg:border",
            shown && "pointer-events-auto",
            LIFT
          )}
          style={{ "--r": `${Math.min(round, 28)}px` } as CSSProperties}
        >
          {buttons.map(({ type, href, name, Icon }, i) => (
            <li key={i} className="min-w-[68px] flex-1 lg:flex-none">
              <A
                href={href}
                {...newTab(href)}
                aria-label={name}
                className="flex min-h-14 flex-col items-center justify-center gap-1 whitespace-nowrap px-1 text-[12px] font-bold text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary lg:flex-row lg:gap-2 lg:px-4 lg:text-[length:var(--step-sm)]"
                style={{ borderRadius: Math.min(round, 22) }}
              >
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full",
                    c.colors === "surface" ? "text-brand-ink" : paint(type).className
                  )}
                  style={paint(type).style as CSSProperties}
                >
                  <Icon className="size-4" />
                </span>
                {c.labels !== "none" && (
                  <span className="max-w-24 truncate leading-relaxed lg:max-w-40">{name}</span>
                )}
              </A>
            </li>
          ))}
        </ul>
      </nav>
    );

  const pulse = c.pulse && (
    <span
      aria-hidden
      className="site-pulse pointer-events-none absolute inset-0 -z-10 bg-primary"
      style={{ borderRadius: round }}
    />
  );
  const item = ({ type, href, name, Icon }: Button, i: number) => {
    const tab = c.layout === "tab";
    const { className, style } = paint(type);
    const written = c.labels === "always" && !tab;
    return (
      <A
        href={href}
        {...newTab(href)}
        aria-label={name}
        onClick={() => setOpen(false)}
        className={cn(
          "group relative flex items-center justify-center gap-2.5 transition-[filter,background-color,transform] [transition-duration:var(--motion-fast)] active:scale-95",
          className,
          tab ? "rounded-[inherit]" : LIFT,
          written && "px-4"
        )}
        style={{
          ...style,
          height: c.size,
          minWidth: c.size,
          borderRadius: tab ? undefined : round,
        }}
      >
        {i === 0 && c.layout === "stack" && pulse}
        <span className="flex shrink-0 [&>svg]:size-full" style={iconSize}>
          <Icon />
        </span>
        {written && <span className="whitespace-nowrap font-bold">{name}</span>}
        {!written && c.labels !== "none" && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute whitespace-nowrap bg-surface px-3 py-1.5 text-[length:var(--step-sm)] font-bold text-heading opacity-0 shadow-md transition-opacity [transition-duration:var(--motion-fast)] group-hover:opacity-100 group-focus-visible:opacity-100",
              start ? "start-[calc(100%+10px)]" : "end-[calc(100%+10px)]"
            )}
            style={{ borderRadius: Math.min(round, 12) }}
          >
            {name}
          </span>
        )}
      </A>
    );
  };

  // ── A strip joined to the edge of the screen, half way up ──
  if (c.layout === "tab") {
    const r = Math.min(round, 18);
    return (
      <nav
        aria-label={label}
        className={cn(
          "fixed top-1/2 z-40 -translate-y-1/2",
          start ? "start-0" : "end-0",
          DEVICES[c.devices],
          hiding
        )}
      >
        <ul
          className={cn("flex flex-col", LIFT)}
          style={
            start
              ? { borderStartEndRadius: r, borderEndEndRadius: r }
              : { borderStartStartRadius: r, borderEndStartRadius: r }
          }
        >
          {buttons.map((b, i) => {
            // Only the outer corners are rounded; the buttons touch each other.
            const top = i === 0 ? r : 0;
            const bottom = i === buttons.length - 1 ? r : 0;
            return (
              <li
                key={i}
                style={
                  start
                    ? { borderStartEndRadius: top, borderEndEndRadius: bottom }
                    : { borderStartStartRadius: top, borderEndStartRadius: bottom }
                }
              >
                {item(b, i)}
              </li>
            );
          })}
        </ul>
      </nav>
    );
  }

  // ── Buttons in a corner, all at once or behind one ──
  const menu = c.layout === "menu";
  const menuText = t(c.menuLabel, locale);
  const hello = t(c.bubble, locale);
  return (
    <nav
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        trigger.current?.focus();
      }}
      className={cn(
        "fixed z-40 flex flex-col",
        start ? "items-start" : "items-end",
        DEVICES[c.devices],
        hiding
      )}
      style={{
        gap: c.gap,
        bottom: `calc(${c.offsetBottom}px + var(--dock, 0px))`,
        [start ? "insetInlineStart" : "insetInlineEnd"]: c.offsetSide,
      }}
    >
      {(!menu || open) && (
        <ul
          className={cn("flex flex-col-reverse", start ? "items-start" : "items-end")}
          style={{ gap: c.gap }}
        >
          {/* Reversed: the first in the list sits lowest, nearest the thumb. */}
          {buttons.map((b, i) => (
            <li key={i} className={cn(menu && "site-fade")}>
              {item(b, i)}
            </li>
          ))}
        </ul>
      )}
      {menu && (
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          aria-label={menuText || (ar ? "تواصل معنا" : "Contact us")}
          onClick={() => {
            setOpen(!open);
            setClosed(hello);
          }}
          className={cn(
            "relative flex items-center justify-center gap-2.5 font-bold transition-[filter,background-color,transform] [transition-duration:var(--motion-fast)] active:scale-95",
            c.colors === "surface"
              ? paint("link").className
              : "bg-primary text-primary-foreground hover:brightness-110",
            menuText && "px-5",
            LIFT
          )}
          style={{ height: c.size, minWidth: c.size, borderRadius: round }}
        >
          {!open && pulse}
          <span className="flex shrink-0 [&>svg]:size-full" style={iconSize}>
            {open ? <X aria-hidden /> : <MessageCircleMore aria-hidden />}
          </span>
          {menuText}
        </button>
      )}
      {hello && hello !== closed && !open && (
        <div
          className={cn(
            "site-fade absolute bottom-0 flex w-max max-w-[min(260px,58vw)] items-center gap-1 rounded-2xl bg-surface p-1",
            LIFT,
            start ? "start-[calc(100%+12px)]" : "end-[calc(100%+12px)]"
          )}
        >
          <A
            href={buttons[0].href}
            {...newTab(buttons[0].href)}
            className="py-2 pe-1 ps-3 leading-snug text-heading"
          >
            {hello}
          </A>
          <button
            type="button"
            aria-label={ar ? "إغلاق الرسالة" : "Close message"}
            onClick={() => setClosed(hello)}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-text hover:bg-secondary"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      )}
    </nav>
  );
}

const distance = (key: "gap" | "offsetSide" | "offsetBottom", label: string, max: number) => ({
  type: "number" as const,
  key,
  label,
  group: "layout" as const,
  min: key === "gap" ? 8 : 0,
  max,
  unit: "px",
  advanced: true,
  // The tab sits flush against the side, halfway down; the bar spans the bottom.
  when: {
    key: "layout",
    in: key === "offsetBottom" ? ["stack", "menu", "bar"] : ["stack", "menu"],
  },
});

export const floatingButtons = defineDesign<Config>({
  id: "floating-buttons",
  name: "أزرار التواصل العائمة",
  description:
    "أزرار تبقى على الشاشة أثناء التمرير: واتساب، اتصال، حجز، فيسبوك، إنستجرام وغيرها. أضف ما تحتاجه ورتبه. الأرقام والروابط تأتي من بيانات العيادة.",
  uses: ["contact"],
  Component: FloatingButtons,
  defaults: {
    channels: [
      {
        ...newChannel("whatsapp"),
        message: { ar: "مرحبًا، أريد الاستفسار.", en: "Hello, I have a question." },
      },
      newChannel("call"),
      newChannel("facebook"),
      newChannel("instagram"),
    ],
    layout: "stack",
    labels: "hover",
    menuLabel: { ar: "", en: "" },
    bubble: { ar: "", en: "" },
    side: "end",
    devices: "all",
    appear: "always",
    colors: "apps",
    shape: "circle",
    size: 54,
    gap: 12,
    offsetSide: 20,
    offsetBottom: 20,
    pulse: false,
  },
  variants: [
    { id: "stack", name: "أزرار ظاهرة", config: {} },
    {
      id: "menu",
      name: "زر واحد يفتح الباقي",
      config: {
        layout: "menu",
        labels: "always",
        menuLabel: { ar: "تواصل معنا", en: "Contact us" },
      },
    },
    {
      id: "chat",
      name: "واتساب برسالة ترحيب",
      config: {
        channels: [newChannel("whatsapp")],
        bubble: { ar: "أهلًا بك! كيف نساعدك؟", en: "Hello! How can we help?" },
        size: 60,
        pulse: true,
      },
    },
    { id: "tab", name: "شريط على جانب الشاشة", config: { layout: "tab", size: 50 } },
    {
      id: "bar",
      name: "شريط أسفل الشاشة",
      config: {
        layout: "bar",
        labels: "always",
        colors: "brand",
        channels: [
          newChannel("call"),
          newChannel("whatsapp"),
          newChannel("map"),
          newChannel("book"),
        ],
      },
    },
  ],
  fields: [
    {
      type: "channels",
      key: "channels",
      label: "الأزرار",
      description: "أول زر هو الأقرب للإصبع. الزر الذي لا رقم له ولا رابط لا يظهر للزوار.",
      group: "content",
      max: 8,
    },
    {
      type: "text",
      key: "menuLabel",
      label: "نص الزر الرئيسي",
      description: "اتركه فارغًا ليظهر رمز فقط.",
      group: "content",
      when: { key: "layout", in: ["menu"] },
    },
    {
      type: "text",
      key: "bubble",
      label: "رسالة ترحيب بجوار الزر",
      description: "الضغط عليها يفتح أول زر، ويمكن للزائر إغلاقها. اتركها فارغة لإخفائها.",
      group: "content",
      when: { key: "layout", in: ["stack", "menu"] },
    },
    {
      type: "select",
      key: "layout",
      shape: true,
      label: "الشكل",
      group: "layout",
      options: [
        { value: "stack", label: "أزرار ظاهرة فوق بعض" },
        { value: "menu", label: "زر واحد يفتح الباقي" },
        { value: "tab", label: "شريط على جانب الشاشة" },
        { value: "bar", label: "شريط أسفل الشاشة" },
      ],
    },
    {
      type: "select",
      key: "side",
      label: "الجهة",
      description: "تنعكس في النسخة الإنجليزية.",
      group: "layout",
      options: [
        { value: "end", label: "يسار الشاشة" },
        { value: "start", label: "يمين الشاشة" },
      ],
      when: { key: "layout", in: ["stack", "menu", "tab"] },
    },
    {
      type: "select",
      key: "devices",
      label: "تظهر على",
      group: "layout",
      options: [
        { value: "all", label: "كل الأجهزة" },
        { value: "phone", label: "الهاتف والتابلت فقط" },
        { value: "desktop", label: "الكمبيوتر فقط" },
      ],
    },
    {
      type: "select",
      key: "appear",
      label: "متى تظهر",
      group: "layout",
      options: [
        { value: "always", label: "من البداية" },
        { value: "scroll", label: "بعد أن ينزل الزائر قليلًا" },
      ],
    },
    {
      type: "select",
      key: "labels",
      label: "أسماء الأزرار",
      description: "الشريط الجانبي يعرض الأسماء عند الإشارة فقط.",
      group: "layout",
      options: [
        { value: "hover", label: "عند الإشارة" },
        { value: "always", label: "ظاهرة دائمًا" },
        { value: "none", label: "بدون" },
      ],
    },
    {
      type: "select",
      key: "colors",
      label: "الألوان",
      group: "style",
      options: [
        { value: "apps", label: "لون كل تطبيق" },
        { value: "brand", label: "لون الموقع" },
        { value: "surface", label: "هادئة" },
      ],
    },
    {
      type: "select",
      key: "shape",
      label: "الحواف",
      group: "style",
      options: [
        { value: "circle", label: "دائرية" },
        { value: "rounded", label: "ناعمة" },
        { value: "square", label: "حادة" },
      ],
    },
    {
      type: "boolean",
      key: "pulse",
      label: "نبض خفيف حول الزر",
      group: "style",
      when: { key: "layout", in: ["stack", "menu"] },
    },
    {
      type: "number",
      key: "size",
      label: "حجم الزر",
      group: "style",
      min: 44,
      max: 76,
      unit: "px",
      when: { key: "layout", in: ["stack", "menu", "tab"] },
    },
    distance("gap", "المسافة بين الأزرار", 32),
    distance("offsetSide", "البعد عن جانب الشاشة", 80),
    distance("offsetBottom", "البعد عن أسفل الشاشة", 160),
  ],
});
