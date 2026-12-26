"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Headset, Mic, Square, Trash2 } from "lucide-react";
import ChatMessageView from "./chat-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  getWebChatMessages,
  getGuestChatMessages,
  getStaffChatMessages,
} from "@/server/actions/chat";
import type { WebChatMessage } from "@clinica/core/server/services/webChat";
import { useRealtimeMessages, useRealtimeResync } from "@/hooks/use-realtime-messages";
import { SenderType } from "@prisma/client";
import type { ChatMessage, ClientToolCall } from "./types";

let idCounter = 0;
const nextId = () => `local-${Date.now()}-${idCounter++}`;

/** Builds the ChatMessage.media field from a stored message's metadata. The bytes
 *  stream from the owner-scoped media endpoint (works for the signed-in patient). */
function mediaFrom(id: string, metadata: unknown): ChatMessage["media"] | undefined {
  const media = (
    metadata as {
      media?: {
        kind: "image" | "video" | "audio" | "document" | "sticker";
        mimeType?: string;
        filename?: string;
        caption?: string;
        width?: number;
        height?: number;
      };
    } | null
  )?.media;
  if (!media) return undefined;
  return {
    kind: media.kind,
    url: `/api/agent/media/${id}`,
    mimeType: media.mimeType,
    filename: media.filename,
    caption: media.caption,
    width: media.width,
    height: media.height,
  };
}

function roleOf(senderType: SenderType): ChatMessage["role"] {
  return senderType === SenderType.USER
    ? "user"
    : senderType === SenderType.ADMIN
      ? "admin"
      : "agent";
}

/** The quoted-message preview for a stored message, if it quotes one. */
function replyToFrom(m: WebChatMessage): ChatMessage["replyTo"] {
  return m.replyTo
    ? { id: m.replyTo.id, role: roleOf(m.replyTo.senderType), snippet: m.replyTo.snippet }
    : undefined;
}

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

// A guest's conversation isn't tied to an account, so its id is the browser's
// only handle on it — persisted here so a reload doesn't start a new one.
const GUEST_CONVERSATION_KEY = "clinica_guest_conversation_id";

/** How often an open guest chat checks for staff replies. */
const GUEST_POLL_MS = 10_000;

/** What differs between the patient widget and the team assistant (#89). */
const VARIANTS = {
  patient: {
    chatUrl: "/api/agent/chat",
    voiceUrl: "/api/agent/voice",
    title: "خدمة العملاء",
    subtitle: "نسعد بخدمتك",
    empty: "مرحباً! كيف يمكنني مساعدتك اليوم؟ يمكنني حجز المواعيد والإجابة عن استفساراتك.",
  },
  staff: {
    chatUrl: "/api/agent/staff/chat",
    voiceUrl: "/api/agent/staff/voice",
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
  const staff = variant === "staff";
  const loadMemberChat = staff ? getStaffChatMessages : getWebChatMessages;
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(() =>
    guest && typeof window !== "undefined"
      ? window.localStorage.getItem(GUEST_CONVERSATION_KEY)
      : null
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [recording, setRecording] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  // Set when the user hits cancel, so `onstop` discards instead of sending.
  const cancelledRef = useRef(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  function rememberConversationId(id: string) {
    setConversationId(id);
    if (guest) window.localStorage.setItem(GUEST_CONVERSATION_KEY, id);
  }

  // TODO: why this is exists ?, the below useEffect it do the samething

  // Resolve the conversation id as soon as the widget mounts, independent of
  // whether the panel has been opened — otherwise the realtime subscription
  // below never starts and admin replies sent before the first open are missed.
  // Guests have no account to resolve a conversation from, so this only
  // applies to logged-in users; a guest's conversationId is only known once
  // it already exists (from localStorage) or after their first message.
  useEffect(() => {
    if (guest) return;
    loadMemberChat().then((state) => {
      if (state) setConversationId(state.conversationId);
    });
  }, [guest, loadMemberChat]);

  // Load the recent history (across sessions) the first time the panel is opened.
  useEffect(() => {
    if (!open || loaded) return;
    setLoaded(true);
    if (guest) {
      if (!conversationId) return;
      getGuestChatMessages(conversationId).then((state) => {
        if (!state) return;
        setMessages(
          state.messages.map((m) => ({
            id: m.id,
            role: roleOf(m.senderType),
            content: m.content,
            createdAt: m.createdAt,
            toolCalls: (m.metadata?.toolCalls as ClientToolCall[] | undefined) ?? undefined,
            replyTo: replyToFrom(m),
          }))
        );
      });
      return;
    }
    loadMemberChat().then((state) => {
      if (!state) return;
      setConversationId(state.conversationId);
      setMessages(
        state.messages.map((m) => ({
          id: m.id,
          role: roleOf(m.senderType),
          content: m.content,
          createdAt: m.createdAt,
          replyTo: replyToFrom(m),
          toolCalls: (m.metadata?.toolCalls as ClientToolCall[] | undefined) ?? undefined,
          // Replay a stored voice note after reload via the owner-scoped
          // signed-url endpoint.
          audioUrl: m.metadata?.voice ? `/api/agent/media/${m.id}` : undefined,
          media: mediaFrom(m.id, m.metadata),
        }))
      );
    });
  }, [open, loaded, guest, conversationId, loadMemberChat]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  // Admin replies land in the DB straight from the inbox. Agent replies are
  // already streamed in via send(), so only ADMIN messages need fetching here
  // (deduped by id in case of overlap).
  const pullStaffReplies = useCallback(() => {
    const load = guest
      ? conversationId
        ? getGuestChatMessages(conversationId)
        : Promise.resolve(null)
      : loadMemberChat();
    load.then((state) => {
      if (!state) return;
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const newAdminMessages = state.messages
          .filter((m) => m.senderType === SenderType.ADMIN && !existingIds.has(m.id))
          .map((m) => ({
            id: m.id,
            role: "admin" as const,
            content: m.content,
            createdAt: m.createdAt,
            media: mediaFrom(m.id, m.metadata),
            replyTo: replyToFrom(m),
          }));
        return newAdminMessages.length ? [...prev, ...newAdminMessages] : prev;
      });
    });
  }, [guest, conversationId, loadMemberChat]);

  // Signed-in users: live events (the API sends them only their own
  // conversation) are used purely as a "something changed" signal to refetch.
  // The team assistant's thread gets no human replies — nothing to listen for.
  const live = !guest && !staff;
  useRealtimeMessages(live ? conversationId : null, pullStaffReplies);
  useRealtimeResync(pullStaffReplies, live && !!conversationId);

  // Guests have no account, so the API can't authorize a live stream — poll instead,
  // only while the chat is open.
  useEffect(() => {
    if (!guest || !open || !conversationId) return;
    const t = setInterval(pullStaffReplies, GUEST_POLL_MS);
    return () => clearInterval(t);
  }, [guest, open, conversationId, pullStaffReplies]);

  const patchAgent = (agentId: string, fn: (m: ChatMessage) => ChatMessage) =>
    setMessages((prev) => prev.map((m) => (m.id === agentId ? fn(m) : m)));

  async function send() {
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    setStreaming(true);

    const agentId = nextId();
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", content: text, createdAt: new Date().toISOString() },
      {
        id: agentId,
        role: "agent",
        content: "",
        createdAt: new Date().toISOString(),
        streaming: true,
        toolCalls: [],
      },
    ]);

    try {
      const res = await fetch(v.chatUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(guest ? { message: text, conversationId } : { message: text }),
      });
      if (!res.ok) throw new Error("network");
      applyWebReply(agentId, await res.json());
    } catch {
      patchAgent(agentId, (m) => ({
        ...m,
        streaming: false,
        error: true,
        content: m.content || "تعذّر الاتصال بالمساعد. حاول مرة أخرى.",
      }));
    } finally {
      setStreaming(false);
      patchAgent(agentId, (m) => ({ ...m, streaming: false }));
    }
  }

  async function startRecording() {
    if (streaming || recording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      cancelledRef.current = false;
      mr.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        // Discarded by the cancel button — drop the audio, send nothing.
        if (cancelledRef.current) {
          chunksRef.current = [];
          return;
        }
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size) sendVoice(blob);
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch (err) {
      console.error("microphone access failed", err);
    }
  }

  function stopRecording() {
    const mr = recorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    setRecording(false);
  }

  /** Stops recording and discards the audio without sending it. */
  function cancelRecording() {
    cancelledRef.current = true;
    const mr = recorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
    setRecording(false);
  }

  async function sendVoice(blob: Blob) {
    if (streaming) return;
    setStreaming(true);

    const userMsgId = nextId();
    const agentId = nextId();
    // Play back the sender's own recording immediately (local, no round-trip).
    const audioUrl = URL.createObjectURL(blob);
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: "", audioUrl, createdAt: new Date().toISOString() },
      {
        id: agentId,
        role: "agent",
        content: "",
        createdAt: new Date().toISOString(),
        streaming: true,
        toolCalls: [],
      },
    ]);

    try {
      const fd = new FormData();
      fd.append("audio", blob, "voice.webm");
      if (guest && conversationId) fd.append("conversationId", conversationId);

      const res = await fetch(v.voiceUrl, { method: "POST", body: fd });
      if (!res.ok) throw new Error("network");
      const data = await res.json();

      // Replace the placeholder with what the server understood.
      if (typeof data.transcript === "string") {
        setMessages((prev) =>
          prev.map((m) => (m.id === userMsgId ? { ...m, content: data.transcript } : m))
        );
      }
      applyWebReply(agentId, data);
    } catch {
      patchAgent(agentId, (m) => ({
        ...m,
        streaming: false,
        error: true,
        content: m.content || "تعذّر الاتصال بالمساعد. حاول مرة أخرى.",
      }));
    } finally {
      setStreaming(false);
      patchAgent(agentId, (m) => ({ ...m, streaming: false }));
    }
  }

  /** Applies a synchronous web reply (text or voice) to the agent bubble. */
  function applyWebReply(
    agentId: string,
    data: {
      conversationId?: string;
      reply?: string | null;
      toolCalls?: ClientToolCall[];
      handoff?: boolean;
      audioMessageId?: string | null;
    }
  ) {
    if (guest && data.conversationId) rememberConversationId(data.conversationId);

    // The assistant didn't answer (staff took over, AI off, no agent on duty, a
    // cap was reached…). Stay silent, exactly like WhatsApp: drop the pending
    // bubble rather than show text that was never stored. Staff see the
    // escalation, and their reply arrives over realtime.
    if (data.handoff) {
      setMessages((prev) => prev.filter((m) => m.id !== agentId));
      return;
    }

    patchAgent(agentId, (m) => ({
      ...m,
      streaming: false,
      content: data.reply ?? m.content,
      toolCalls: data.toolCalls ?? m.toolCalls,
      ...(data.audioMessageId
        ? { audioUrl: `/api/agent/media/${data.audioMessageId}`, autoPlayAudio: true }
        : {}),
    }));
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
