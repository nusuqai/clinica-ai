import Link from "next/link";
import { BookMarked, ChevronLeft } from "lucide-react";
import { requirePlatformAdmin } from "@/lib/auth";
import type { getPlatformWhatsappOverview } from "@clinica/core/server/services/whatsappOverview";
import { load } from "@/lib/api";
import type { WhatsappConfigStatus } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import PageHeader from "@/components/admin/page-header";
import { Card } from "@/components/ui/card";
import { Figure } from "@/app/platform/_components/ai/figures";
import { count } from "@/app/platform/_components/ai/format";

type State = "connected" | "incomplete" | "unlinked" | "none";

const STATE: Record<State, { label: string; dot: string; rank: number }> = {
  unlinked: { label: "مفصول", dot: "bg-red-500", rank: 0 },
  incomplete: { label: "إعداد ناقص", dot: "bg-amber-500", rank: 1 },
  none: { label: "غير مُعدّ", dot: "bg-muted-foreground/40", rank: 2 },
  connected: { label: "متصل", dot: "bg-emerald-500", rank: 3 },
};

/** An official number is usable only once its ids and token are all stored. */
const metaComplete = (n: WhatsappConfigStatus) => !!(n.phoneNumberId && n.wabaId && n.hasToken);

function clinicState(numbers: WhatsappConfigStatus[]): State {
  if (numbers.length === 0) return "none";
  const live = numbers.filter((n) => !n.unlinkedAt);
  if (live.length === 0) return "unlinked";
  if (live.some((n) => n.provider === "META_CLOUD" && !metaComplete(n))) return "incomplete";
  return "connected";
}

function numberLabel(n: WhatsappConfigStatus) {
  if (n.provider === "META_CLOUD")
    return n.phone ? `+${n.phone}` : `Cloud · ${n.phoneNumberId ?? "—"}`;
  return n.phone ? `+${n.phone}` : "واتساب ويب (لم يُربط)";
}

/**
 * Every active clinic's WhatsApp at a glance, problems first. Status is what
 * the platform has recorded (numbers set up, unlinked, missing credentials);
 * a WhatsApp Web number's live link is checked from the clinic's WhatsApp tab.
 */
export default async function PlatformWhatsappPage() {
  await requirePlatformAdmin();
  const { clinics } = await load<typeof getPlatformWhatsappOverview>("platform/whatsapp");

  const rows = clinics
    .map((c) => ({ ...c, state: clinicState(c.numbers) }))
    .sort(
      (a, b) => STATE[a.state].rank - STATE[b.state].rank || a.name.localeCompare(b.name, "ar")
    );
  const tally = (s: State) => rows.filter((r) => r.state === s).length;

  return (
    <div>
      <PageHeader
        title="حالة واتساب"
        subtitle="أرقام واتساب لكل العيادات النشطة. افتح العيادة لإعداد رقم أو فحص اتصاله."
        action={
          <Link
            href="/platform/whatsapp/guide"
            className="inline-flex items-center gap-1.5 font-sans text-sm text-primary hover:underline"
          >
            <BookMarked className="h-4 w-4" />
            دليل الإعداد
          </Link>
        }
      />

      <section className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
        {(["connected", "unlinked", "incomplete", "none"] as State[]).map((s) => (
          <div key={s} className="bg-card p-5">
            <Figure
              label={STATE[s].label}
              value={count(tally(s))}
              tone={
                s === "unlinked" && tally(s) > 0
                  ? "danger"
                  : s === "incomplete" && tally(s) > 0
                    ? "warning"
                    : "default"
              }
            />
          </div>
        ))}
      </section>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-10 text-center font-sans text-sm text-muted-foreground">
            لا توجد عيادات نشطة.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {rows.map((c) => (
              <li key={c.clinicId}>
                <Link
                  href={`/platform/clinics/${c.clinicId}?tab=whatsapp`}
                  className="group flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-muted/40"
                >
                  <div className="min-w-[12rem] flex-1">
                    <p className="font-sans text-sm font-semibold text-foreground">{c.name}</p>
                    <p className="inline-flex items-center gap-1.5 font-sans text-xs text-muted-foreground">
                      <span className={cn("h-2 w-2 rounded-full", STATE[c.state].dot)} />
                      {STATE[c.state].label}
                    </p>
                  </div>
                  <div className="flex flex-[2] flex-wrap gap-2">
                    {c.numbers.length === 0 && (
                      <span className="font-sans text-xs text-muted-foreground">لا توجد أرقام</span>
                    )}
                    {c.numbers.map((n) => {
                      const broken =
                        !!n.unlinkedAt || (n.provider === "META_CLOUD" && !metaComplete(n));
                      return (
                        <span
                          key={n.id}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-sans text-xs",
                            n.unlinkedAt
                              ? "border-red-500/30 bg-red-500/5 text-red-700"
                              : broken
                                ? "border-amber-500/30 bg-amber-500/5 text-amber-700"
                                : "border-border bg-card text-foreground"
                          )}
                        >
                          <span className="text-muted-foreground">
                            {n.provider === "META_CLOUD" ? "رسمي" : "ويب"}
                          </span>
                          <span dir="ltr" className="tabular-nums">
                            {numberLabel(n)}
                          </span>
                          {n.isPrimary && <span className="text-muted-foreground">· رئيسي</span>}
                          {n.branchName && (
                            <span className="text-muted-foreground">· {n.branchName}</span>
                          )}
                          {n.unlinkedAt && <span>· مفصول</span>}
                          {!n.unlinkedAt && n.provider === "META_CLOUD" && !metaComplete(n) && (
                            <span>· بيانات ناقصة</span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
