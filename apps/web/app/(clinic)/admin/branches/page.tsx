import { can, requirePermission } from "@/lib/auth";
import type { branchesPage } from "@clinica/core/server/screens/admin";
import { load } from "@/lib/api";
import PageHeader from "@/components/admin/page-header";
import BranchesManager from "./_components/branches-manager";

export default async function AdminBranchesPage() {
  // "clinic" manages every branch and the list itself; "branches" alone edits
  // the details of the member's own branches and nothing else.
  const ctx = await requirePermission(["clinic", "branches"]);
  const branches = await load<typeof branchesPage>("branches");

  return (
    <div>
      <PageHeader title="الفروع" subtitle={`${branches.length} فرع`} />
      <BranchesManager branches={branches} canManageStructure={can(ctx, "clinic")} />
    </div>
  );
}
