"use client";

import { Mic, Send, Trash2 } from "lucide-react";
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "@/components/chat/types";
import { useAssistantChat } from "@/hooks/use-assistant-chat";
import type { ChatConfig } from "./bubble";
import { Talk } from "./talk";

const ICON =
  "flex size-11 shrink-0 items-center justify-center hover:brightness-110 disabled:opacity-45";

/** The clinic's assistant, on a real website. Arabic only, like the websites. */
export function LiveTalk({ config: c, guest }: { config: ChatConfig; guest: boolean }) {
  const { messages, streaming, recording, send, startRecording, stopRecording, cancelRecording } =
    useAssistantChat({ guest, open: true });
  const lines = useMemo(
    () => messages.map((m) => ({ id: m.id, mine: m.role === "user", body: <Body message={m} /> })),
    [messages]
  );
  const shape = { borderRadius: c.radius };

  return (
    <Talk
      config={c}
      lines={lines}
      busy={streaming || recording}
      onSay={send}
      // Voice needs an account: the system keeps the recording with the patient.
      voice={
        guest ? undefined : recording ? (
          <>
            <button
              type="button"
              onClick={cancelRecording}
              aria-label="إلغاء التسجيل"
              className={`${ICON} bg-secondary text-heading`}
              style={shape}
            >
              <Trash2 aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              onClick={stopRecording}
              aria-label="إرسال التسجيل"
              className={`${ICON} bg-primary text-primary-foreground motion-safe:animate-pulse`}
              style={shape}
            >
              <Send aria-hidden className="size-5 rtl:-scale-x-100" />
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={streaming}
            onClick={startRecording}
            aria-label="تسجيل رسالة صوتية"
            className={`${ICON} bg-primary text-primary-foreground`}
            style={shape}
          >
            <Mic aria-hidden className="size-5" />
          </button>
        )
      }
    />
  );
}

function Body({ message: m }: { message: ChatMessage }) {
  if (m.streaming && !m.content)
    return (
      <span role="status" aria-label="المساعد يكتب" className="inline-flex gap-1.5 py-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-2 rounded-full bg-current opacity-50 motion-safe:animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
    );
  return (
    <>
      {m.role === "admin" && <p className="font-bold">فريق العيادة</p>}
      {m.replyTo?.snippet && (
        <p className="line-clamp-2 border-s-2 border-current ps-3 opacity-80">
          {m.replyTo.snippet}
        </p>
      )}
      {m.audioUrl && (
        <audio
          controls
          autoPlay={m.autoPlayAudio}
          src={m.audioUrl}
          className="h-10 w-60 max-w-full"
        />
      )}
      {m.media && <Media media={m.media} />}
      {m.content &&
        (m.role === "user" ? (
          <p className="whitespace-pre-wrap">{m.content}</p>
        ) : (
          <div className="space-y-2 [&_a]:font-bold [&_a]:underline [&_ol]:list-decimal [&_ol]:ps-5 [&_table]:block [&_table]:overflow-x-auto [&_td]:pe-4 [&_ul]:list-disc [&_ul]:ps-5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
          </div>
        ))}
    </>
  );
}

function Media({ media }: { media: NonNullable<ChatMessage["media"]> }) {
  if (media.kind === "image" || media.kind === "sticker")
    return (
      // eslint-disable-next-line @next/next/no-img-element -- private, streamed to its owner
      <img src={media.url} alt={media.caption ?? "صورة"} className="max-h-64 rounded-lg" />
    );
  if (media.kind === "video")
    return <video controls preload="none" src={media.url} className="max-h-64 rounded-lg" />;
  return (
    <a href={media.url} target="_blank" rel="noopener noreferrer" className="font-bold underline">
      {media.filename ?? "ملف مرفق"}
    </a>
  );
}
