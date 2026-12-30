import Link from "next/link";
import { AlertTriangle, Plus } from "lucide-react";
import { requirePermission } from "@/lib/auth";
import PageHeader from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { load } from "@/lib/api";
import type { campaignsPage } from "@clinica/core/server/screens/campaigns";
import { CampaignStatusBadge } from "./_components/status-badge";

const head = "px-4 py-3 text-start text-xs font-medium text-muted-foreground";
const fmtDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("ar-EG", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso))
    : "—";

export default async function CampaignsPage() {
  await requirePermission("campaigns");
  const campaigns = await load<typeof campaignsPage>("campaigns");
  const attention = campaigns.filter((c) => c.needsAction || c.status === "PAUSED");

  return (
    <div>
      <PageHeader
        title="الحملات"
        subtitle="رسائل واتساب جماعية لمرضاك، تُرسل على مهل من أرقام العيادة"
        action={
          <Button asChild>
            <Link href="/admin/campaigns/new">
              <Plus className="h-4 w-4" />
              حملة جديدة
            </Link>
          </Button>
        }
      />

      {attention.length > 0 && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 font-sans text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <div>
            <p className="font-medium">
              {attention.length === 1
                ? "حملة متوقفة تحتاج تدخلك"
                : `${attention.length} حملات متوقفة تحتاج تدخلك`}
            </p>
            <p className="mt-0.5 text-xs">
              {attention.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && "، "}
                  <Link href={`/admin/campaigns/${c.id}`} className="underline underline-offset-2">
                    {c.name}
                  </Link>
                </span>
              ))}
            </p>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table className="w-full font-sans text-sm">
            <TableHeader>
              <TableRow className="border-b border-border bg-muted/40">
                <TableHead className={head}>الحملة</TableHead>
                <TableHead className={head}>الحالة</TableHead>
                <TableHead className={head}>التقدم</TableHead>
                <TableHead className={head}>فشل / تخطي</TableHead>
                <TableHead className={head}>حجوزات</TableHead>
                <TableHead className={head}>البداية</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center">
                    <p className="text-foreground">لا توجد حملات بعد</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      أنشئ حملتك الأولى لإرسال عرض أو تذكير لمرضاك على واتساب
                    </p>
                  </TableCell>
                </TableRow>
              )}
              {campaigns.map((c) => {
                const base = c.total - c.skipped;
                const pct = base > 0 ? Math.round((c.sent / base) * 100) : 0;
                return (
                  <TableRow key={c.id} className="transition-colors hover:bg-muted/30">
                    <TableCell className="px-4 py-3">
                      <Link
                        href={`/admin/campaigns/${c.id}`}
                        className="font-medium text-foreground transition-colors hover:text-primary"
                      >
                        {c.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {c.provider === "META_CLOUD" ? "الرقم الرسمي" : "واتساب ويب"}
                        {c.createdBy && ` · ${c.createdBy}`}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <CampaignStatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="flex min-w-40 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {c.sent}/{base}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs tabular-nums text-muted-foreground">
                      {c.failed} / {c.skipped}
                    </TableCell>
                    <TableCell className="px-4 py-3 tabular-nums">{c.bookings}</TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {c.status === "SCHEDULED"
                        ? `مجدولة ${fmtDate(c.scheduledAt)}`
                        : fmtDate(c.startedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
