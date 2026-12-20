"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Headset, Mic, Square, Trash2 } from "lucide-react";
import ChatMessageView from "./chat-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAssistantChat } from "@/hooks/use-assistant-chat";
import type { ChatMessage } from "./types";

/** A gap this long between two messages starts a new visit — shown as a date
 *  divider (matches the default session window). */
const DIVIDER_GAP_MS = 30 * 60_000;

/** "اليوم · ١٠:٣٠" / "أمس · …" / "٥ نوفمبر · …" (year only when not this year). */
function dividerLabel(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const time = d.toLocaleTimeString("ar-EG", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === now.toDateString()) return `اليوم · ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `أمس · ${time}`;
  const date = d.toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "long",
    ...(d.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
  return `${date} · ${time}`;
}

/** Whether message i opens a new visit (first message, or after a long gap). */
function startsVisit(messages: ChatMessage[], i: number): boolean {
  const at = messages[i].createdAt;
  if (!at) return false;
  if (i === 0) return true;
  const prev = messages[i - 1].createdAt;
  return !!prev && new Date(at).getTime() - new Date(prev).getTime() > DIVIDER_GAP_MS;
}

/** What differs between the patient widget and the team assistant (#89). */
const VARIANTS = {
  patient: {
    title: "خدمة العملاء",
    subtitle: "نسعد بخدمتك",
    empty: "مرحباً! كيف يمكنني مساعدتك اليوم؟ يمكنني حجز المواعيد والإجابة عن استفساراتك.",
  },
  staff: {
    title: "مساعد الفريق",
    subtitle: "اسألني عن العيادة أو اطلب مني إجراءً",
    empty:
      "مرحباً! اسألني مثلاً: «كم موعد عندنا بكرة؟» أو «ما التصعيدات المفتوحة؟»، أو اطلب مني تأكيد موعد أو إلغاءه — سأعرض عليك ما سأفعله قبل التنفيذ.",
  },
} as const;

export default function ChatBubble({
  guest = false,
  variant = "patient",
}: {
  guest?: boolean;
  /** "staff" = the team assistant on the clinic dashboards. */
  variant?: keyof typeof VARIANTS;
}) {
  const v = VARIANTS[variant];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const {
    messages,
    streaming,
    recording,
    send: sendText,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAssistantChat({ guest, variant, open });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  function send() {
    if (!input.trim() || streaming) return;
    sendText(input);
    setInput("");
  }

  return (
    <>
      {/* Launcher */}
      <Button
        size="icon"
        onClick={() => setOpen((v) => !v)}
        aria-label={v.title}
        className="fixed bottom-20 end-6 z-40 h-14 w-14 rounded-full shadow-lg transition-all [&_svg]:size-6"
      >
        {open ? <X /> : <MessageCircle />}
      </Button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-44 end-6 z-40 flex h-[min(44rem,calc(90vh-8rem))] w-[min(36rem,calc(100vw-3rem))] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl">
          <div className="flex flex-shrink-0 items-center gap-2 bg-primary px-4 py-3 text-white">
            <Headset className="h-5 w-5" />
            <div>
              <p className="font-heading text-sm font-semibold">{v.title}</p>
              <p className="text-[11px] text-white/70">{v.subtitle}</p>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" dir="rtl">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-muted-foreground">
                <Headset className="h-10 w-10 opacity-30" />
                <p className="font-sans text-xs">{v.empty}</p>
              </div>
            )}
            {messages.map((m, i) => (
              <Fragment key={m.id}>
                {startsVisit(messages, i) && (
                  <div className="flex justify-center py-1">
                    <span className="rounded-full bg-muted px-3 py-1 font-sans text-[11px] text-muted-foreground">
                      {dividerLabel(m.createdAt!)}
                    </span>
                  </div>
                )}
                <ChatMessageView message={m} />
              </Fragment>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="flex-shrink-0 border-t border-border px-3 py-3">
            <div className="flex items-end gap-2">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={recording ? "جارٍ التسجيل..." : "اكتب رسالتك..."}
                rows={1}
                disabled={streaming || recording}
                dir="rtl"
                className="max-h-40 min-h-10 flex-1 overflow-y-auto bg-card leading-relaxed"
              />
              {/* Record voice when there's nothing typed; send when there is. */}
              {recording ? (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={cancelRecording}
                    aria-label="إلغاء التسجيل"
                    className="h-10 w-10 shrink-0 rounded-xl bg-card text-muted-foreground"
                  >
                    <Trash2 />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={stopRecording}
                    aria-label="إرسال التسجيل"
                    className="h-10 w-10 shrink-0 animate-pulse rounded-xl"
                  >
                    <Square />
                  </Button>
                </>
              ) : input.trim() ? (
                <Button
                  size="icon"
                  onClick={send}
                  loading={streaming}
                  className="h-10 w-10 shrink-0 rounded-xl"
                >
                  {!streaming && <Send />}
                </Button>
              ) : (
                <Button
                  size="icon"
                  onClick={startRecording}
                  loading={streaming}
                  aria-label="تسجيل رسالة صوتية"
                  className="h-10 w-10 shrink-0 rounded-xl"
                >
                  {!streaming && <Mic />}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
