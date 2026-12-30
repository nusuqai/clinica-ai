"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Ban, MessageSquare, Pause, Play, Search } from "lucide-react";
import { toast } from "sonner";
import type { CampaignRecipientStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";
import {
  NUMBER_STATUS_LABEL,
  PAUSE_REASON_LABEL,
  RECIPIENT_STATUS_LABEL,
  SKIP_REASON_LABEL,
  formatAddress,
  formatDuration,
} from "@clinica/core/lib/campaigns/shared";
import type { CampaignDetail } from "@clinica/core/server/services/campaigns/campaigns";
import {
  campaignControlAction,
  campaignRecipientsAction,
  moveRecipientsAction,
  resumeNumberAction,
} from "@/server/actions/campaigns";
import { CampaignStatusBadge } from "./status-badge";
import { numberLabel } from "./number-label";

type NumberOption = {
  id: string;
  phone: string | null;
  isPrimary: boolean;
  branchName: string | null;
};
type RecipientsPage = NonNullable<Awaited<ReturnType<typeof campaignRecipientsAction>>>;

const fmt = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("ar-EG", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso))
    : "—";
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export default function CampaignDetailView({
  detail: d,
  numbers,
}: {
  detail: CampaignDetail;
  numbers: NumberOption[];
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [busy, startBusy] = useTransition();
  const live = d.status === "RUNNING" || d.status === "SCHEDULED";

  // Live campaign: poll at the campaign's shortest gap between messages (no
  // number sends faster than that), but not under the sender's 10 s cron tick.
  // Each tick refreshes the numbers and the recipients table; hidden tabs skip.
  const pollMs = Math.max(d.settings.gapMinSec, 10) * 1000;
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      setTick((n) => n + 1);
    }, pollMs);
    return () => clearInterval(t);
  }, [live, pollMs, router]);

  const control = (action: "pause" | "resume" | "cancel") =>
    startBusy(async () => {
      const r = await campaignControlAction(d.id, action);
      if (!r.ok) toast.error(r.error);
      router.refresh();
    });

  const cancel = () =>
    confirm({
      title: "إلغاء الحملة",
      description: <>إلغاء حملة «{d.name}»؟</>,
      warning: `ما أُرسل يبقى، و${d.totals.pending + d.totals.paused} مستلم لن تصلهم الرسالة. لا يمكن التراجع.`,
      onConfirm: async () => {
        const r = await campaignControlAction(d.id, "cancel");
        router.refresh();
        return r.ok ? undefined : { error: r.error };
      },
    });

  const t = d.totals;
  const base = t.total - t.skipped;
  const done = ["FINISHED", "CANCELLED"].includes(d.status);

  return (
    <div className="font-sans">
      <Link
        href="/admin/campaigns"
        className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="h-3.5 w-3.5 ltr:rotate-180" />
        الحملات
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-heading text-2xl font-bold text-foreground">{d.name}</h1>
            <CampaignStatusBadge status={d.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {d.provider === "META_CLOUD" ? "الرقم الرسمي" : "واتساب ويب"}
            {d.createdBy && ` · أنشأها ${d.createdBy}`}
            {d.status === "SCHEDULED"
              ? ` · تبدأ ${fmt(d.scheduledAt)}`
              : d.startedAt
                ? ` · بدأت ${fmt(d.startedAt)}`
                : ""}
            {d.finishedAt && ` · انتهت ${fmt(d.finishedAt)}`}
          </p>
        </div>
        {!done && (
          <div className="flex gap-2">
            {(d.status === "RUNNING" || d.status === "SCHEDULED") && (
              <Button variant="outline" disabled={busy} onClick={() => control("pause")}>
                <Pause className="h-4 w-4" />
                إيقاف مؤقت
              </Button>
            )}
            {d.status === "PAUSED" && (
              <Button disabled={busy} onClick={() => control("resume")}>
                <Play className="h-4 w-4 rtl:-scale-x-100" />
                استئناف
              </Button>
            )}
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={busy}
              onClick={cancel}
            >
              <Ban className="h-4 w-4" />
              إلغاء
            </Button>
          </div>
        )}
      </div>

      {/* Progress — the focal number */}
      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">أُرسلت</p>
            <p className="mt-1 text-4xl font-semibold tabular-nums text-foreground">
              {t.sent}
              <span className="text-lg font-normal text-muted-foreground"> / {base}</span>
            </p>
          </div>
          {live && d.etaSeconds > 0 && (
            <p className="text-sm text-muted-foreground">
              المتبقي حوالي{" "}
              <span className="font-medium text-foreground">{formatDuration(d.etaSeconds)}</span>
            </p>
          )}
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary"
            style={{ width: `${pct(t.read, base)}%` }}
            title="قُرئت"
          />
          <div
            className="h-full bg-primary/60"
            style={{ width: `${pct(t.delivered - t.read, base)}%` }}
            title="وصلت"
          />
          <div
            className="h-full bg-primary/30"
            style={{ width: `${pct(t.sent - t.delivered, base)}%` }}
            title="أُرسلت"
          />
          <div
            className="h-full bg-destructive/60"
            style={{ width: `${pct(t.failed, base)}%` }}
            title="فشلت"
          />
        </div>
        <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="وصلت" value={t.delivered} sub={`${pct(t.delivered, t.sent)}% من المرسل`} />
          <Stat label="قُرئت" value={t.read} sub={`${pct(t.read, t.delivered)}% من الواصل`} />
          <Stat label="ردّوا" value={t.replied} sub={`${pct(t.replied, t.sent)}%`} />
          <Stat label="طلبوا الإيقاف" value={t.optedOut} />
          <Stat
            label="حجوزات"
            value={d.bookings.count}
            sub={d.bookings.completed ? `${d.bookings.completed} مكتملة` : undefined}
          />
          <Stat
            label="إيراد الحجوزات المكتملة"
            value={d.bookings.revenue.toLocaleString("ar-EG")}
          />
        </div>
        <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>
            وحدات الرسائل{" "}
            <span className="font-medium tabular-nums text-foreground">{d.units.campaign}</span>
          </span>
          <span>
            وحدات ردود المساعد بسبب الحملة{" "}
            <span className="font-medium tabular-nums text-foreground">{d.units.aiReplies}</span>
          </span>
          <span>
            فشلت <span className="font-medium tabular-nums text-foreground">{t.failed}</span>
          </span>
          {Object.entries(d.skippedByReason).map(([k, v]) => (
            <span key={k}>
              {SKIP_REASON_LABEL[k as keyof typeof SKIP_REASON_LABEL] ?? "تخطي"}{" "}
              <span className="font-medium tabular-nums text-foreground">{v}</span>
            </span>
          ))}
        </div>
      </Card>

      {/* One lane per sending number */}
      <h2 className="mb-3 font-heading text-base font-semibold text-foreground">الأرقام</h2>
      <div className="mb-6 grid gap-3 md:grid-cols-2">
        {d.numbers.map((n) => (
          <NumberLane
            key={n.whatsappConfigId}
            campaignId={d.id}
            lane={n}
            numbers={numbers}
            live={live}
          />
        ))}
      </div>

      <Recipients campaignId={d.id} numbers={d.numbers} tick={tick} />

      <details className="mt-6 rounded-xl border border-border p-4 text-sm">
        <summary className="cursor-pointer font-medium text-foreground">الرسالة والإعدادات</summary>
        <div className="mt-3 space-y-3">
          {d.texts.map((txt, i) => (
            <p key={i} className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3">
              {txt}
            </p>
          ))}
          {d.template && (
            <p className="text-xs text-muted-foreground">
              القالب خارج 24 ساعة: {d.template.name} ({d.template.language})
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            فاصل {d.settings.gapMinSec}–{d.settings.gapMaxSec} ث · حد يومي {d.settings.dailyCap} لكل
            رقم ·{" "}
            {d.settings.hoursEnabled
              ? `من ${d.settings.hoursStart} إلى ${d.settings.hoursEnd}`
              : "طوال اليوم"}{" "}
            · استبعاد {d.settings.cooldownDays} يوم · احتساب الحجز {d.settings.attributionDays} يوم
          </p>
        </div>
      </details>
    </div>
  );
}

function NumberLane({
  campaignId,
  lane: n,
  numbers,
  live,
}: {
  campaignId: string;
  lane: CampaignDetail["numbers"][number];
  numbers: NumberOption[];
  live: boolean;
}) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [target, setTarget] = useState("");
  const others = numbers.filter((x) => x.id !== n.whatsappConfigId);
  const base = n.total - n.skipped;
  const paused = n.status === "PAUSED" && n.pausedReason;

  return (
    <Card className={cn("p-4", paused && "border-amber-300")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground" dir="ltr">
            {n.phone ? `+${n.phone}` : "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            {n.branch ? `فرع ${n.branch}` : "على مستوى العيادة"}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs",
            n.status === "SENDING"
              ? "bg-emerald-100 text-emerald-700"
              : paused
                ? "bg-amber-100 text-amber-700"
                : "bg-muted text-muted-foreground"
          )}
        >
          {paused ? PAUSE_REASON_LABEL[n.pausedReason!] : NUMBER_STATUS_LABEL[n.status]}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${pct(n.sent, base)}%` }}
          />
        </div>
        <span className="text-xs tabular-nums text-muted-foreground">
          {n.sent}/{base}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {n.status === "WAITING" && "ينتظر انتهاء حملة أخرى على هذا الرقم"}
        {n.status === "SENDING" &&
          live &&
          n.nextSendAt &&
          `الرسالة التالية ${fmt(n.nextSendAt)} · المتبقي ${formatDuration(n.etaSeconds)}`}
        {n.failed > 0 && ` · فشل ${n.failed}`}
      </p>
      {paused && (n.paused > 0 || n.pending > 0) && (
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <p className="text-xs text-amber-800">
            {n.paused + n.pending} مستلم متوقف — استأنف بعد حل المشكلة، أو انقلهم لرقم آخر.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const r = await resumeNumberAction(campaignId, n.whatsappConfigId);
                  if (!r.ok) toast.error(r.error);
                  router.refresh();
                })
              }
            >
              استئناف هذا الرقم
            </Button>
            {others.length > 0 && (
              <div className="flex gap-2">
                <Select value={target} onValueChange={setTarget}>
                  <SelectTrigger className="h-8 w-44 text-xs">
                    <SelectValue placeholder="نقل إلى..." />
                  </SelectTrigger>
                  <SelectContent>
                    {others.map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {numberLabel(o)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  disabled={!target || busy}
                  onClick={() =>
                    start(async () => {
                      const r = await moveRecipientsAction(campaignId, n.whatsappConfigId, target);
                      if (r.ok) toast.success(`نُقل ${r.data.moved} مستلم`);
                      else toast.error(r.error);
                      router.refresh();
                    })
                  }
                >
                  نقل
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

const STATUS_FILTERS: (CampaignRecipientStatus | "all")[] = [
  "all",
  "PENDING",
  "SENT",
  "DELIVERED",
  "READ",
  "FAILED",
  "SKIPPED",
  "PAUSED",
  "CANCELLED",
];

function Recipients({
  campaignId,
  numbers,
  tick,
}: {
  campaignId: string;
  numbers: CampaignDetail["numbers"];
  /** Bumped by the live poll: re-reads the current page. */
  tick: number;
}) {
  const [status, setStatus] = useState<CampaignRecipientStatus | "all">("all");
  const [config, setConfig] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<RecipientsPage | null>(null);

  useEffect(() => {
    const t = setTimeout(async () => {
      const r = await campaignRecipientsAction(campaignId, {
        status: status === "all" ? null : status,
        whatsappConfigId: config === "all" ? null : config,
        query,
        page,
      });
      setData(r);
    }, 250);
    return () => clearTimeout(t);
  }, [campaignId, status, config, query, page, tick]);

  const phoneOf = new Map(numbers.map((n) => [n.whatsappConfigId, n.phone]));
  const pages = data ? Math.ceil(data.total / data.pageSize) : 0;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-base font-semibold text-foreground">المستلمون</h2>
        <div className="flex flex-wrap gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="بحث..."
              className="ps-9"
            />
          </div>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as typeof status);
              setPage(0);
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_FILTERS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s === "all" ? "كل الحالات" : RECIPIENT_STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {numbers.length > 1 && (
            <Select
              value={config}
              onValueChange={(v) => {
                setConfig(v);
                setPage(0);
              }}
            >
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأرقام</SelectItem>
                {numbers.map((n) => (
                  <SelectItem key={n.whatsappConfigId} value={n.whatsappConfigId}>
                    {n.phone ? `+${n.phone}` : "—"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                <th className="px-4 py-3 text-start font-medium">المستلم</th>
                <th className="px-4 py-3 text-start font-medium">الحالة</th>
                {numbers.length > 1 && <th className="px-4 py-3 text-start font-medium">من رقم</th>}
                <th className="px-4 py-3 text-start font-medium">أُرسلت</th>
                <th className="px-4 py-3 text-start font-medium">تفاعل</th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!data && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    جارٍ التحميل...
                  </td>
                </tr>
              )}
              {data?.rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted-foreground">
                    لا يوجد مستلمون بهذه الفلاتر
                  </td>
                </tr>
              )}
              {data?.rows.map((r) => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="px-4 py-2.5">
                    <p className="text-foreground">{r.name ?? "—"}</p>
                    <p className="text-xs text-muted-foreground" dir="ltr">
                      {formatAddress(r.address)}
                    </p>
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="text-foreground">{RECIPIENT_STATUS_LABEL[r.status]}</p>
                    {(r.skipReason || r.errorMessage) && (
                      <p
                        className="max-w-56 truncate text-xs text-muted-foreground"
                        title={r.errorMessage ?? undefined}
                      >
                        {r.skipReason ? SKIP_REASON_LABEL[r.skipReason] : r.errorMessage}
                      </p>
                    )}
                    {r.usedTemplate && <p className="text-xs text-muted-foreground">عبر القالب</p>}
                  </td>
                  {numbers.length > 1 && (
                    <td className="px-4 py-2.5 text-xs text-muted-foreground" dir="ltr">
                      {phoneOf.get(r.whatsappConfigId)
                        ? `+${phoneOf.get(r.whatsappConfigId)}`
                        : "—"}
                    </td>
                  )}
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{fmt(r.sentAt)}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {[r.repliedAt && "ردّ", r.bookings > 0 && `حجز ${r.bookings}`]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-2.5">
                    {r.conversationId && (
                      <Link
                        href={`/admin/messages?id=${r.conversationId}`}
                        className="inline-flex rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        aria-label="فتح المحادثة"
                      >
                        <MessageSquare className="h-4 w-4" />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {data!.total} مستلم · صفحة {page + 1} من {pages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                السابق
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page + 1 >= pages}
                onClick={() => setPage((p) => p + 1)}
              >
                التالي
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
