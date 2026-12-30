import { Suspense } from "react";
import { can, requirePermission } from "@/lib/auth";
import type { inboxPage } from "@clinica/core/server/screens/admin";
import { api, load, route, withQuery } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import ChatInbox from "@/components/admin/chat-inbox";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface PageProps {
  searchParams: Promise<{
    id?: string;
    q?: string;
    channel?: string;
    show?: string;
    label?: string;
    branch?: string;
  }>;
}

export default async function AdminMessagesPage({ searchParams }: PageProps) {
  const { id: rawId, q, channel, show, label, branch } = await searchParams;
  // The `id` query param is user-controlled (URL bar, bookmarks, stale
  // links) — never pass it on unvalidated.
  const id = rawId && UUID_RE.test(rawId) ? rawId : undefined;

  const ctx = await requirePermission("messages");
  const { clinic, user } = ctx;

  // Opening a conversation acknowledges the viewer's "assigned to you" alert —
  // before the reads below, so the list/counter already reflect it.
  if (id) await api.post(route`inbox/conversations/${id}/acknowledge`);

  const inbox = await load<typeof inboxPage>(
    withQuery("inbox", { id, query: q, channel, show, label, branch })
  );

  // Seen now — after the read above, which still says what was new.
  if (inbox.open) await api.post(route`inbox/conversations/${inbox.open.id}/read`);

  return (
    <div className="flex h-full flex-col">
      {/* Mobile: the inbox is full-screen, WhatsApp-style — no page title. */}
      <div className="hidden md:block">
        <PageHeader title="الرسائل" subtitle="إدارة محادثات المرضى عبر واتساب والويب" />
      </div>
      <Suspense>
        <ChatInbox
          conversations={inbox.conversations}
          selectedConversation={inbox.open}
          messages={inbox.messages}
          hasOlderMessages={inbox.hasOlder}
          internalNotes={inbox.notes}
          clinicId={clinic.id}
          currentUserId={user.id}
          currentUserName={user.profile.fullName}
          staffNames={inbox.staffNames}
          agentNames={inbox.agentNames}
          canOpenPatientProfile={can(ctx, "patients")}
          labels={inbox.labels}
          teammates={inbox.teammates}
          branches={inbox.branches}
          requestedId={id ?? null}
          whatsappNumbers={inbox.numbers}
        />
      </Suspense>
    </div>
  );
}
