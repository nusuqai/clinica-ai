"use client";

import { Bot, MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { actionVars } from "@/lib/website/colors";
import type { ListItem } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import { useSite } from "../site-root";

interface Config {
  title: L10n;
  status: L10n;
  greeting: L10n;
  questions: ListItem[];
  buttonLabel: L10n;
  look: "round" | "pill" | "edge";
  side: "start" | "end";
  color: string | null;
  size: number;
  windowSize: "medium" | "large" | "xlarge";
  offsetSide: number;
  offsetBottom: number;
  radius: number;
}

interface Message {
  mine: boolean;
  text: string;
}

/** On a phone the window fills the screen whatever its size. */
const WINDOWS = {
  medium: "sm:h-[min(560px,calc(100vh-48px))] sm:w-[380px]",
  large: "sm:h-[min(720px,calc(100vh-48px))] sm:w-[480px]",
  xlarge: "sm:h-[min(860px,calc(100vh-48px))] sm:w-[min(640px,calc(100vw-48px))]",
};

const LIFT = "shadow-[0_2px_6px_rgb(0_0_0/0.14),0_12px_36px_-8px_rgb(0_0_0/0.32)]";

function ChatBubble({ config: c }: SectionProps<Config>) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const start = c.side === "start";
  const edge = c.look === "edge";
  const label = t(c.buttonLabel, locale) || t(c.title, locale);

  useEffect(() => {
    if (open) box.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    end.current?.parentElement?.scrollTo({ top: end.current.offsetTop });
  }, [messages]);

  const say = (text: string) => {
    if (!text.trim()) return;
    // The question just pressed goes away; typing goes on from the box.
    box.current?.focus({ preventScroll: true });
    setMessages((all) => [
      ...all,
      { mine: true, text },
      // The assistant itself is connected in the logic phase.
      {
        mine: false,
        text: ar
          ? "هذه معاينة للشكل. في الموقع الحقيقي يرد هنا مساعد العيادة."
          : "This is a preview. On the real website the clinic's assistant answers here.",
      },
    ]);
  };
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  const side = { [start ? "insetInlineStart" : "insetInlineEnd"]: c.offsetSide };
  return (
    <div
      style={actionVars(c.color) as CSSProperties}
      onKeyDown={(e) => e.key === "Escape" && open && close()}
    >
      {open && (
        <div
          role="dialog"
          aria-label={t(c.title, locale)}
          data-tone="surface"
          className={cn(
            "site-fade fixed z-50 flex flex-col overflow-hidden bg-surface text-text",
            // Beside the edge on a screen; on a phone it fills the width.
            "inset-x-3 bottom-3 top-16 sm:inset-x-auto sm:bottom-6 sm:top-auto",
            WINDOWS[c.windowSize],
            start ? "sm:start-[var(--side)]" : "sm:end-[var(--side)]",
            LIFT
          )}
          style={{ borderRadius: c.radius, "--side": `${c.offsetSide}px` } as CSSProperties}
        >
          <header className="flex items-center gap-3 bg-primary p-4 text-primary-foreground">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
              <Bot aria-hidden className="size-5" />
            </span>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="site-heading block truncate">{t(c.title, locale)}</span>
              <span className="block truncate text-[length:var(--step-sm)]">
                {t(c.status, locale)}
              </span>
            </span>
            <button
              type="button"
              onClick={close}
              aria-label={ar ? "إغلاق المحادثة" : "Close chat"}
              className="flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-primary-foreground/15"
            >
              <X aria-hidden className="size-5" />
            </button>
          </header>
          <div className="relative flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            <Line text={t(c.greeting, locale)} mine={false} radius={c.radius} />
            {!messages.length && c.questions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {c.questions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => say(t(q.text, locale))}
                    className="min-h-11 border border-border px-4 text-start text-heading hover:bg-secondary"
                    style={{ borderRadius: c.radius }}
                  >
                    {t(q.text, locale)}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <Line key={i} {...m} radius={c.radius} />
            ))}
            <div ref={end} />
          </div>
          <form
            className="flex gap-2 border-t border-border p-3"
            onSubmit={(e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              say(box.current!.value);
              box.current!.value = "";
            }}
          >
            <input
              ref={box}
              aria-label={ar ? "رسالتك" : "Your message"}
              placeholder={ar ? "اكتب رسالتك" : "Write a message"}
              className="h-11 min-w-0 flex-1 border border-border bg-surface px-4 text-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{ borderRadius: c.radius }}
            />
            <button
              type="submit"
              aria-label={ar ? "إرسال" : "Send"}
              className="flex size-11 shrink-0 items-center justify-center bg-primary text-primary-foreground hover:brightness-110"
              style={{ borderRadius: c.radius }}
            >
              <Send aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
          </form>
        </div>
      )}
      {!open && (
        <button
          ref={trigger}
          type="button"
          aria-expanded={false}
          aria-label={label}
          onClick={() => setOpen(true)}
          className={cn(
            "fixed z-40 flex items-center justify-center gap-2.5 bg-primary font-bold text-primary-foreground transition-[filter,transform] [transition-duration:var(--motion-fast)] hover:brightness-110 active:scale-95",
            LIFT,
            edge && "top-1/2 h-fit -translate-y-1/2 py-5 [writing-mode:vertical-rl]",
            edge && (start ? "start-0 rounded-e-2xl" : "end-0 rounded-s-2xl"),
            c.look === "pill" && "px-5"
          )}
          style={
            edge
              ? { width: 48 }
              : {
                  ...side,
                  bottom: `calc(${c.offsetBottom}px + var(--dock, 0px))`,
                  height: c.size,
                  minWidth: c.size,
                  borderRadius: 999,
                }
          }
        >
          <MessageCircle aria-hidden className="size-6 shrink-0" />
          {c.look !== "round" && label}
        </button>
      )}
    </div>
  );
}

function Line({ text, mine, radius }: Message & { radius: number }) {
  return (
    <p
      className={cn(
        "w-fit max-w-[85%] px-4 py-2.5",
        mine ? "ms-auto bg-primary text-primary-foreground" : "bg-secondary text-heading"
      )}
      style={{
        borderRadius: radius,
        [mine ? "borderEndEndRadius" : "borderEndStartRadius"]: 4,
      }}
    >
      {text}
    </p>
  );
}

const distance = (key: "offsetSide" | "offsetBottom", label: string) => ({
  type: "number" as const,
  key,
  label,
  group: "layout" as const,
  min: 0,
  max: 160,
  unit: "px",
  advanced: true,
});

export const chatBubble = defineDesign<Config>({
  id: "chat-bubble",
  name: "فقاعة المحادثة",
  description:
    "تفتح محادثة مع المساعد الذكي للعيادة. ضعها في الجهة المقابلة لأزرار التواصل العائمة.",
  Component: ChatBubble,
  defaults: {
    title: { ar: "مساعد العيادة", en: "Clinic assistant" },
    status: { ar: "يرد في أي وقت", en: "Answers any time" },
    greeting: {
      ar: "أهلًا بك! أساعدك في اختيار الطبيب، والأسعار، وحجز موعد.",
      en: "Hello! I can help you choose a doctor, check prices and book a visit.",
    },
    questions: [
      { text: { ar: "أريد حجز موعد", en: "I want to book a visit" } },
      { text: { ar: "أي طبيب يناسب حالتي؟", en: "Which doctor do I need?" } },
      { text: { ar: "ما أسعار الكشف؟", en: "How much is a visit?" } },
    ],
    buttonLabel: { ar: "اسأل المساعد", en: "Ask the assistant" },
    look: "round",
    side: "start",
    color: null,
    size: 58,
    windowSize: "large",
    offsetSide: 20,
    offsetBottom: 20,
    radius: 18,
  },
  variants: [
    { id: "round", name: "زر دائري", config: {} },
    { id: "pill", name: "زر عليه كلام", config: { look: "pill", size: 52 } },
    { id: "edge", name: "لسان على جانب الشاشة", config: { look: "edge" } },
  ],
  fields: [
    { type: "text", key: "title", label: "اسم المساعد", group: "content" },
    { type: "text", key: "status", label: "سطر تحت الاسم", group: "content" },
    {
      type: "text",
      key: "greeting",
      label: "أول رسالة",
      group: "content",
      multiline: true,
    },
    {
      type: "items",
      key: "questions",
      label: "أسئلة جاهزة للضغط",
      group: "content",
      max: 5,
      itemFields: [{ key: "text", label: "السؤال" }],
    },
    {
      type: "text",
      key: "buttonLabel",
      label: "نص الزر",
      group: "content",
    },
    {
      type: "select",
      key: "look",
      shape: true,
      label: "شكل الزر",
      group: "style",
      options: [
        { value: "round", label: "دائري" },
        { value: "pill", label: "عليه كلام" },
        { value: "edge", label: "لسان جانبي" },
      ],
    },
    {
      type: "select",
      key: "side",
      label: "الجهة",
      description: "تنعكس في النسخة الإنجليزية.",
      group: "layout",
      options: [
        { value: "start", label: "يمين الشاشة" },
        { value: "end", label: "يسار الشاشة" },
      ],
    },
    {
      type: "select",
      key: "windowSize",
      label: "حجم نافذة المحادثة",
      description: "على الهاتف تملأ الشاشة دائمًا.",
      group: "layout",
      options: [
        { value: "medium", label: "متوسطة" },
        { value: "large", label: "كبيرة" },
        { value: "xlarge", label: "كبيرة جدًا" },
      ],
    },
    { type: "color", key: "color", label: "اللون", group: "style" },
    {
      type: "number",
      key: "size",
      label: "حجم الزر",
      group: "style",
      min: 48,
      max: 76,
      unit: "px",
      when: { key: "look", in: ["round", "pill"] },
    },
    {
      type: "number",
      key: "radius",
      label: "استدارة نافذة المحادثة",
      group: "style",
      min: 0,
      max: 28,
      unit: "px",
      advanced: true,
    },
    distance("offsetSide", "البعد عن جانب الشاشة"),
    distance("offsetBottom", "البعد عن أسفل الشاشة"),
  ],
});
