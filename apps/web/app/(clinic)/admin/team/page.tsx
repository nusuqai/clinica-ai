import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { requireClinicMember, roleHome } from "@/lib/auth";
import type { teamPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import TeamManager from "./_components/team-manager";

// Team & roles — the clinic ADMIN only. There is no permission that opens this
// page, so staff can never change who may do what.
export default async function AdminTeamPage() {
  const ctx = await requireClinicMember();
  if (ctx.role !== Role.ADMIN) redirect(roleHome(ctx.role));

  const { members, roles, branches } = await load<typeof teamPage>("team");

  return (
    <div>
      <PageHeader
        title="فريق العمل"
        subtitle="أضف أعضاء الفريق وحدّد ما يستطيع كل دور إدارته في العيادة"
      />
      <TeamManager
        members={members}
        roles={roles}
        branches={branches}
        currentUserId={ctx.user.id}
      />
    </div>
  );
}
