"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Channel } from "@prisma/client";
import { Bot, ChevronRight, Globe, MessagesSquare, Search, Smartphone } from "lucide-react";
import { toast } from "sonner";
import type { AssistantChat } from "@clinica/core/server/services/staff/chats";
import type { MessageItem, MessagePage } from "@clinica/core/server/services/messages";
import { MessageBubble } from "@/components/admin/inbox/message-bubble";
import { LocalTime, formatDateTime } from "@/components/admin/inbox/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { getOlderAssistantMessagesAction } from "@/server/actions/staff-assistant";

const PATH = "/admin/assistant/chats";
const number = (n: number) => n.toLocaleString("ar-EG");

type OpenChat = MessagePage & { id: string };

/** The team's chats with their assistant, for the clinic admin to read. Nothing here can
 *  write to a chat. */
export default function AssistantChats({
  usageDays,
  chats,
  open,
}: {
  usageDays: number;
  chats: AssistantChat[];
  open: OpenChat | null;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? chats.filter((c) => c.name.toLowerCase().includes(q)) : chats;
  const selected = open && chats.find((c) => c.id === open.id);

  return (
    <Card className="flex h-[calc(100dvh-6rem)] overflow-hidden md:h-auto md:min-h-0 md:flex-1">
      <aside
        className={cn(
          "min-h-0 w-full flex-col border-border md:flex md:w-80 md:shrink-0 md:border-e",
          selected ? "hidden" : "flex"
        )}
      >
        <div className="relative border-b border-border p-3">
          <Search className="pointer-events-none absolute start-6 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم العضو"
            aria-label="ابحث باسم العضو"
            className="ps-9"
          />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.map((c) => (
            <li key={c.id} className="border-b border-border/60">
              <Link
                href={`${PATH}?id=${c.id}`}
                aria-current={c.id === open?.id ? "page" : undefined}
                className={cn(
                  "block px-4 py-3 font-sans transition-colors hover:bg-muted/50",
                  c.id === open?.id && "bg-primary/5"
                )}
              >
                <span className="flex items-center gap-2">
                  <ChannelIcon channel={c.channel} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                    {c.name}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    <LocalTime value={c.lastMessageAt} format={formatDateTime} />
                  </span>
                </span>
                <span className="mt-1 block truncate text-xs text-muted-foreground" dir="auto">
                  {c.lastMessage.replace(/[*_#`]+/g, "")}
                </span>
                <span className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <RoleBadge label={c.roleLabel} />
                  {number(c.replies)} رد خلال {number(usageDays)} يوماً
                </span>
              </Link>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-4 py-10 text-center font-sans text-sm text-muted-foreground">
              {q ? "لا يوجد عضو بهذا الاسم" : "لم يستخدم أحد من الفريق المساعد بعد"}
            </li>
          )}
        </ul>
      </aside>

      {open && selected ? (
        <Thread key={open.id} chat={selected} page={open} usageDays={usageDays} />
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center gap-3 text-muted-foreground md:flex">
          <MessagesSquare className="size-10 opacity-40" />
          <p className="font-sans text-sm">اختر محادثة لعرضها</p>
        </div>
      )}
    </Card>
  );
}

function Thread({
  chat,
  page,
  usageDays,
}: {
  chat: AssistantChat;
  page: OpenChat;
  usageDays: number;
}) {
  const [messages, setMessages] = useState<MessageItem[]>(page.messages);
  const [hasOlder, setHasOlder] = useState(page.hasOlder);
  const [loading, startLoading] = useTransition();

  const loadOlder = () =>
    startLoading(async () => {
      const [oldest] = messages;
      const older = await getOlderAssistantMessagesAction(chat.id, {
        id: oldest.id,
        createdAt: oldest.createdAt,
      });
      if (!older) {
        toast.error("تعذّر تحميل الرسائل الأقدم");
        return;
      }
      setMessages((now) => [...older.messages, ...now]);
      setHasOlder(older.hasOlder);
    });

  const jumpTo = (id: string) =>
    document.getElementById(`msg-${id}`)?.scrollIntoView({ block: "center" });

  return (
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-3 md:px-5">
        <Button asChild variant="ghost" size="icon-sm" className="md:hidden">
          <Link href={PATH} aria-label="رجوع إلى المحادثات">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
            <ChannelIcon channel={chat.channel} />
            <span className="truncate">{chat.name}</span>
            <RoleBadge label={chat.roleLabel} />
          </h2>
          <p className="mt-0.5 flex items-center gap-1 font-sans text-xs text-muted-foreground">
            <Bot className="size-3.5" />
            آخر {number(usageDays)} يوماً: {number(chat.replies)} رد، {number(chat.units)} وحدة
          </p>
        </div>
      </header>
      {/* Reversed, so the browser itself opens the chat on its newest message and stays in
          place when older ones are added above. The space below clears the chat bubble. */}
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
        <div className="mb-auto space-y-3 px-3 pb-24 pt-4 md:px-5">
          {hasOlder && (
            <div className="flex justify-center">
              <Button variant="outline" size="sm" onClick={loadOlder} disabled={loading}>
                {loading && <Spinner className="size-4" />}
                عرض الرسائل الأقدم
              </Button>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={m.id} className="space-y-3">
              {m.sessionId !== messages[i - 1]?.sessionId && (
                <p className="pt-2 text-center font-sans text-[11px] text-muted-foreground">
                  <LocalTime value={m.createdAt} format={formatDateTime} />
                </p>
              )}
              <MessageBubble
                readOnly
                msg={{ ...m, kind: "message", key: m.id }}
                contactName={chat.name}
                onJump={jumpTo}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ChannelIcon({ channel }: { channel: Channel }) {
  const whatsapp = channel === Channel.WHATSAPP;
  const Icon = whatsapp ? Smartphone : Globe;
  return (
    <Icon
      className="size-4 shrink-0 text-muted-foreground"
      aria-label={whatsapp ? "واتساب" : "لوحة التحكم"}
    />
  );
}

function RoleBadge({ label }: { label: string | null }) {
  return (
    <Badge variant={label ? "neutral" : "outline"} className="shrink-0 text-[10px]">
      {label ?? "غادر الفريق"}
    </Badge>
  );
}
