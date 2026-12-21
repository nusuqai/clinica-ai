import { CalendarClock, MapPin, Package } from "lucide-react";
import { BAND_CANVAS, LANDING_CONTAINER, SectionIntro } from "./landing-ui";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PAYMENT_STATUS_LABEL, creditLineText } from "@clinica/core/lib/packages";
import type { PatientPackageView } from "@clinica/core/server/services/packages";

const shortDay = (key: string) => key.split("-").reverse().join("/");
const fmtDate = (d: Date) =>
  new Date(d).toLocaleDateString("ar-EG", { day: "numeric", month: "short" });

/** The signed-in patient's active packages: what's left, until when, recent use. */
export function MyPackagesSection({
  packages,
  names,
}: {
  packages: PatientPackageView[];
  names: { categories: Record<string, string>; services: Record<string, string> };
}) {
  const active = packages.filter((p) => p.status === "ACTIVE");
  if (active.length === 0) return null;
  const lookup = {
    category: (id: string) => names.categories[id],
    service: (id: string) => names.services[id],
  };
  return (
    <section id="my-packages" className={BAND_CANVAS}>
      <div className={LANDING_CONTAINER}>
        <SectionIntro
          kicker="باقاتي"
          title="باقاتي النشطة"
          description="الرصيد المتبقي في كل باقة وآخر استخداماتها."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {active.map((p) => {
            const uses = p.ledger.filter((l) => l.type === "CONSUME").slice(0, 3);
            return (
              <div
                key={p.id}
                className="rounded-[18px] border border-border bg-surface p-[22px] shadow-[0_8px_24px_-18px_rgb(var(--brand-primary)/0.18)] transition-[border-color,box-shadow] duration-200 hover:border-accent/50 hover:shadow-[0_20px_40px_-20px_rgb(var(--brand-primary)/0.25)]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                    <Package className="h-[18px] w-[18px]" />
                  </span>
                  <p className="font-heading text-[17px] font-semibold text-heading">{p.name}</p>
                  {p.paymentStatus === "UNPAID" && (
                    <Badge variant="warning">{PAYMENT_STATUS_LABEL.UNPAID}</Badge>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 font-sans text-xs text-text/50">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {p.branchName}
                  </span>
                  <span className="flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5" />
                    صالحة حتى {shortDay(p.expiresOn)}
                  </span>
                </div>
                <div className="mt-4 space-y-3">
                  {p.balances.map((b) => {
                    const remaining = Math.max(0, b.total - b.used);
                    return (
                      <div key={b.id}>
                        <div className="mb-1 flex justify-between gap-2 font-sans text-sm">
                          <span className="text-text/70">
                            {creditLineText({ ...b, quantity: b.total }, lookup)}
                          </span>
                          <span className="font-semibold text-text">
                            متبقٍ {remaining} {b.creditType === "SESSIONS" ? "جلسة" : "وحدة"}
                          </span>
                        </div>
                        <Progress value={b.total ? (remaining / b.total) * 100 : 0} />
                      </div>
                    );
                  })}
                </div>
                {uses.length > 0 && (
                  <div className="mt-3 border-t border-border pt-3 font-sans text-xs text-text/60">
                    {uses.map((u) => (
                      <p key={u.id}>
                        {fmtDate(u.createdAt)} · {u.serviceName ?? "استخدام"} · {-u.quantity}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
