import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireClinicMember, roleHome } from "@/lib/auth";
import { getAssistantChatMessages, listAssistantChats } from "@/server/services/staff/chats";
import PageHeader from "@/components/admin/page-header";
import AssistantChats from "@/components/admin/staff-assistant/assistant-chats";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The team's chats with their assistant — clinic ADMIN only, like its settings.
export default async function AssistantChatsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const ctx = await requireClinicMember();
  if (ctx.role !== Role.ADMIN) redirect(roleHome(ctx.role));

  // From the URL: never passed on unvalidated.
  const { id: rawId } = await searchParams;
  const id = typeof rawId === "string" && UUID_RE.test(rawId) ? rawId : null;
  const [{ usageDays, chats }, page] = await Promise.all([
    listAssistantChats(ctx.clinic.id),
    id ? getAssistantChatMessages(ctx.clinic.id, id) : null,
  ]);
  const open = id && page ? { id, ...page } : null;

  return (
    <div className="flex h-full flex-col">
      <div className={open ? "hidden md:block" : undefined}>
        <PageHeader
          title="محادثات مساعد الفريق"
          subtitle="محادثات أعضاء الفريق مع المساعد الذكي واستهلاكهم — للاطلاع فقط"
        />
      </div>
      <AssistantChats usageDays={usageDays} chats={chats} open={open} />
    </div>
  );
}
