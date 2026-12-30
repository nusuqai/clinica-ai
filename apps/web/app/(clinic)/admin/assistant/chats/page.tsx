import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireClinicMember, roleHome } from "@/lib/auth";
import type { assistantChatsPage } from "@clinica/core/server/screens/admin";
import { load, withQuery } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import AssistantChats from "@/components/admin/staff-assistant/assistant-chats";

// The team's chats with their assistant — clinic ADMIN only, like its settings.
export default async function AssistantChatsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const ctx = await requireClinicMember();
  if (ctx.role !== Role.ADMIN) redirect(roleHome(ctx.role));

  const { id } = await searchParams;
  const { usageDays, chats, open } = await load<typeof assistantChatsPage>(
    withQuery("team-assistant/chats", { id })
  );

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
