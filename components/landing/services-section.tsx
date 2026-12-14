"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Clock, Package, Sparkles, Tag } from "lucide-react";
import { toast } from "sonner";
import type { PricingType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { publicServiceProvidersAction, requestMyPackageAction } from "@/server/actions/patient";
import { durationText, servicePriceText } from "@/lib/catalog";
import { formatFee } from "@/lib/currency";
import { useBookingStudio } from "./booking-studio";
import { CardDeck } from "./card-deck";
import { SummaryCard } from "./summary-card";
import {
  BAND_CANVAS,
  SHOWCASE_GRID,
  BAND_WHITE,
  CARD_FOOTER,
  CARD_SHELL,
  LANDING_CONTAINER,
  SEGMENTED_ITEM,
  CHIP_BORDER,
  SUMMARY_BG,
  SectionIntro,
  pad2,
} from "./landing-ui";

/** A service as the public landing shows it (never carries AI-only notes). */
export interface LandingService {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  pricingType: PricingType;
  unitLabel: string | null;
  description: string | null;
  durationMin: number | null;
  bookable: boolean;
  price: number | null;
  offer: { label: string; price: number | null; endsAt: string | null } | null;
  tiers: { minQty: number; maxQty: number | null; price: number }[];
}

export interface LandingPackage {
  id: string;
  name: string;
  categoryName: string;
  description: string | null;
  terms: string | null;
  includes: string[];
  price: number;
  validityDays: number;
  branches: { id: string; name: string }[];
}

const ALL = "all";
const shortDay = (key: string) => key.split("-").reverse().slice(0, 2).join("/");

/**
 * The clinic's catalog on its landing page: services by category with their
 * price and live offer, a "book" button (pick the practitioner → the booking
 * modal with the service preselected), and the prepaid packages, which a
 * signed-in patient can request.
 */
export function ServicesSection({
  services,
  packages,
  isAuthenticated,
  isPatient,
  appointmentsHref,
  loginHref,
  registerHref,
}: {
  services: LandingService[];
  packages: LandingPackage[];
  isAuthenticated: boolean;
  isPatient: boolean;
  appointmentsHref?: string;
  loginHref?: string;
  registerHref?: string;
}) {
  const categories = useMemo(
    () => [...new Map(services.map((s) => [s.categoryId, s.categoryName])).entries()],
    [services]
  );
  const [category, setCategory] = useState(ALL);
  const [srvIdx, setSrvIdx] = useState(0);
  const [pkgIdx, setPkgIdx] = useState(0);
  const [picking, setPicking] = useState<LandingService | null>(null);
  const { startBooking } = useBookingStudio();
  const [requesting, setRequesting] = useState<LandingPackage | null>(null);

  if (services.length === 0 && packages.length === 0) return null;
  const visible = category === ALL ? services : services.filter((s) => s.categoryId === category);
  const activeCategory = categories.find(([id]) => id === category)?.[1] ?? null;

  // Summary figures for the services in view.
  const prices = visible.map((s) => s.price).filter((v): v is number => v != null);
  const durations = visible.map((s) => s.durationMin).filter((v): v is number => !!v);
  const minDur = durations.length ? Math.min(...durations) : null;
  const maxDur = durations.length ? Math.max(...durations) : null;
  const srvCurrentIdx = Math.min(srvIdx, Math.max(visible.length - 1, 0));
  const pkgCurrentIdx = Math.min(pkgIdx, Math.max(packages.length - 1, 0));

  const renderService = (s: LandingService, idx: number, interactive: boolean) => {
    const priceText = servicePriceText(s);
    const offerPrice =
      s.offer?.price != null
        ? s.pricingType === "PER_UNIT"
          ? `${formatFee(s.offer.price)} / ${s.unitLabel ?? "وحدة"}`
          : formatFee(s.offer.price)
        : null;
    const byDoctor = s.price == null && (s.pricingType === "FIXED" || s.pricingType === "PER_UNIT");
    return (
      <article className={CARD_SHELL}>
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-l from-accent via-accent/40 to-transparent opacity-75"
        />
        <div className="flex flex-1 flex-col p-[22px]">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-background">
              <Sparkles className="h-5 w-5 text-accent" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-sans text-xs text-text/50">
                <span className="font-heading font-semibold tabular-nums text-accent">
                  {pad2(idx + 1)}
                </span>
                {categories.length > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate font-medium">{s.categoryName}</span>
                  </>
                )}
              </div>
              {s.durationMin && (
                <div className="mt-0.5 flex items-center gap-1 font-sans text-[11px] text-text/60">
                  <Clock className="h-3 w-3" />
                  {durationText(s.durationMin)}
                </div>
              )}
            </div>
          </div>
          <h3 className="font-heading text-lg font-semibold leading-snug text-text">{s.name}</h3>
          {s.description && (
            <p className="mt-2.5 line-clamp-2 font-sans text-sm leading-relaxed text-text/60">
              {s.description}
            </p>
          )}
          {s.offer && (
            <div className="mt-auto pt-3.5">
              <span className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3 font-sans text-xs font-medium text-accent">
                <Tag className="h-3.5 w-3.5" />
                <span>{s.offer.label}</span>
                {s.offer.endsAt && (
                  <span className="text-text/50">حتى {shortDay(s.offer.endsAt)}</span>
                )}
              </span>
            </div>
          )}
        </div>
        <div className={CARD_FOOTER}>
          <div className="min-w-0">
            {byDoctor ? (
              <>
                <div className="font-sans text-sm text-text/60">السعر حسب الطبيب</div>
                {offerPrice && (
                  <div className="font-heading text-base font-bold tabular-nums leading-tight text-accent">
                    {offerPrice}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="font-sans text-[11px] text-text/50">السعر</div>
                {offerPrice ? (
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-heading text-xl font-bold tabular-nums leading-tight text-text">
                      {offerPrice}
                    </span>
                    <span className="font-sans text-xs text-text/40 line-through">{priceText}</span>
                  </div>
                ) : (
                  <div className="font-heading text-xl font-bold tabular-nums leading-tight text-text">
                    {priceText}
                  </div>
                )}
              </>
            )}
          </div>
          {s.bookable && (
            <Button
              tabIndex={interactive ? undefined : -1}
              onClick={() => setPicking(s)}
              className="h-auto shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-semibold hover:bg-accent"
            >
              احجز الخدمة
            </Button>
          )}
        </div>
      </article>
    );
  };

  const renderPackage = (p: LandingPackage, _idx: number, interactive: boolean) => (
    <article className={CARD_SHELL}>
      <div className="flex flex-1 flex-col p-[22px]">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3.5 font-sans text-xs">
          <span className="truncate font-semibold text-accent">{p.categoryName}</span>
          <span className="shrink-0 tabular-nums text-text/60">
            صالحة {p.validityDays} يوماً من الشراء
          </span>
        </div>
        <h3 className="mt-4 font-heading text-lg font-semibold text-text">{p.name}</h3>
        <p className="mt-2 font-sans text-sm leading-relaxed text-text/70">
          {p.includes.join(" + ")}
        </p>
        {p.description && (
          <p className="mt-2.5 font-sans text-xs leading-relaxed text-text/60">{p.description}</p>
        )}
      </div>
      <div className={CARD_FOOTER}>
        <div>
          <div className="font-sans text-[11px] text-text/50">إجمالي الباقة</div>
          <div className="font-heading text-xl font-bold tabular-nums leading-tight text-text">
            {formatFee(p.price)}
          </div>
        </div>
        <Button
          tabIndex={interactive ? undefined : -1}
          onClick={() => setRequesting(p)}
          className="h-auto shrink-0 rounded-xl px-4 py-2.5 text-[13px] font-semibold hover:bg-accent"
        >
          اطلب الباقة
        </Button>
      </div>
    </article>
  );

  return (
    <>
      {services.length > 0 && (
        <section id="services" className={BAND_WHITE}>
          <div className={LANDING_CONTAINER}>
            <SectionIntro
              index={2}
              kicker="الخدمات والأسعار"
              title="خدماتنا وأسعارها"
              description="اختر الخدمة واحجز موعدك مباشرة"
            />

            {categories.length > 1 && (
              <ToggleGroup
                type="single"
                value={category}
                onValueChange={(v) => {
                  if (!v) return;
                  setCategory(v);
                  setSrvIdx(0);
                }}
                className="mb-7 flex flex-wrap justify-start gap-1.5"
              >
                <ToggleGroupItem value={ALL} className={`${SEGMENTED_ITEM} ${CHIP_BORDER}`}>
                  الكل
                </ToggleGroupItem>
                {categories.map(([id, name]) => (
                  <ToggleGroupItem
                    key={id}
                    value={id}
                    className={`${SEGMENTED_ITEM} ${CHIP_BORDER}`}
                  >
                    {name}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}

            <div className={SHOWCASE_GRID}>
              <CardDeck
                items={visible}
                index={srvCurrentIdx}
                onIndexChange={setSrvIdx}
                getKey={(s) => s.id}
                renderCard={renderService}
                label="الخدمات"
              />
              <SummaryCard
                image={SUMMARY_BG}
                icon={Sparkles}
                chip={activeCategory ? "القسم الحالي" : "جميع الخدمات"}
                countLabel={`${visible.length} خدمة`}
                title={activeCategory ?? "خدماتنا وأسعارها"}
                description="اختر الخدمة واحجز موعدك مباشرة"
                stats={[
                  { value: String(visible.length), label: "خدمات" },
                  {
                    value: prices.length ? formatFee(Math.min(...prices)) : "—",
                    label: "يبدأ من",
                  },
                  {
                    value:
                      minDur == null
                        ? "—"
                        : minDur === maxDur
                          ? `${minDur} د`
                          : `${minDur}–${maxDur} د`,
                    label: "مدة الجلسة",
                  },
                ]}
                current={
                  visible[srvCurrentIdx]
                    ? {
                        label: "الخدمة المعروضة حالياً",
                        name: visible[srvCurrentIdx].name,
                        index: srvCurrentIdx,
                        total: visible.length,
                      }
                    : null
                }
              />
            </div>
          </div>
        </section>
      )}

      {packages.length > 0 && (
        <section id="packages" className={BAND_CANVAS}>
          <div className={LANDING_CONTAINER}>
            <SectionIntro
              index={services.length > 0 ? 3 : 2}
              kicker="الباقات"
              title="الباقات"
              description="اطلب الباقة واستخدمها في حجوزاتك، ويُدفع المبلغ في العيادة."
            />
            <div className={SHOWCASE_GRID}>
              <CardDeck
                items={packages}
                index={pkgCurrentIdx}
                onIndexChange={setPkgIdx}
                getKey={(p) => p.id}
                renderCard={renderPackage}
                label="الباقات"
              />
              <SummaryCard
                image={SUMMARY_BG}
                icon={Package}
                chip="الباقات"
                countLabel={`${packages.length} باقة`}
                title="باقات العيادة"
                description="سعر واحد للباقة وصلاحية محددة لاستخدامها في حجوزاتك."
                stats={[
                  { value: String(packages.length), label: "باقات" },
                  {
                    value: formatFee(Math.min(...packages.map((p) => p.price))),
                    label: "تبدأ من",
                  },
                  {
                    value: `${Math.max(...packages.map((p) => p.validityDays))} يوماً`,
                    label: "أطول صلاحية",
                  },
                ]}
                current={{
                  label: "الباقة المعروضة حالياً",
                  name: packages[pkgCurrentIdx].name,
                  index: pkgCurrentIdx,
                  total: packages.length,
                }}
              />
            </div>
          </div>
        </section>
      )}

      {picking && (
        <ProviderPicker
          service={picking}
          onClose={() => setPicking(null)}
          onPick={(doctor) => {
            startBooking({ ...doctor, displayName: doctor.name, services: [] }, [picking.id]);
            setPicking(null);
          }}
        />
      )}
      {requesting && (
        <RequestPackageDialog
          pkg={requesting}
          canRequest={isAuthenticated && isPatient}
          loginHref={loginHref}
          onClose={() => setRequesting(null)}
        />
      )}
    </>
  );
}

/** Also used by clinic websites (components/site/booking-actions.tsx). */
export function ProviderPicker({
  service,
  onClose,
  onPick,
}: {
  service: Pick<LandingService, "id" | "name">;
  onClose: () => void;
  onPick: (doctor: { id: string; name: string; specialty: string }) => void;
}) {
  const [providers, setProviders] = useState<Awaited<
    ReturnType<typeof publicServiceProvidersAction>
  > | null>(null);
  useEffect(() => {
    let live = true;
    publicServiceProvidersAction(service.id).then((list) => {
      if (!live) return;
      // A single practitioner: go straight to booking.
      if (list.length === 1)
        onPick({ id: list[0].id, name: list[0].name, specialty: list[0].specialty });
      else setProviders(list);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service.id]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface">
        <DialogTitle className="font-heading text-lg font-bold text-text">
          {service.name}
        </DialogTitle>
        <DialogDescription className="font-sans text-sm text-text/60">
          اختر من يقدّم لك الخدمة
        </DialogDescription>
        {!providers ? (
          <div className="flex justify-center py-6">
            <Spinner className="text-accent" />
          </div>
        ) : providers.length === 0 ? (
          <Alert>لا يوجد من يقدّم هذه الخدمة حالياً.</Alert>
        ) : (
          // A big center has dozens of practitioners: the list scrolls, the dialog stays on screen.
          <div className="-me-2 flex max-h-[min(60vh,26rem)] flex-col gap-2 overflow-y-auto pe-2">
            {providers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPick({ id: p.id, name: p.name, specialty: p.specialty })}
                className="flex flex-col items-start rounded-xl border border-border px-4 py-3 text-start transition-colors hover:border-accent hover:bg-accent/5"
              >
                <span className="flex items-center gap-2 font-sans text-sm font-semibold text-text">
                  <Sparkles className="h-4 w-4 text-accent" />
                  {p.name}
                </span>
                <span className="font-sans text-xs text-text/50">
                  {[p.specialty, p.branches.join("، ")].filter(Boolean).join(" · ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Also used by clinic websites (components/site/booking-actions.tsx). */
export function RequestPackageDialog({
  pkg,
  canRequest,
  loginHref = "/login",
  onClose,
}: {
  pkg: LandingPackage;
  canRequest: boolean;
  loginHref?: string;
  onClose: () => void;
}) {
  const [branchId, setBranchId] = useState(pkg.branches[0]?.id ?? "");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [isPending, startTransition] = useTransition();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface">
        <DialogTitle className="font-heading text-lg font-bold text-text">{pkg.name}</DialogTitle>
        <DialogDescription className="font-sans text-sm text-text/60">
          {pkg.includes.join(" + ")} · {formatFee(pkg.price)} · صالحة {pkg.validityDays} يوماً
        </DialogDescription>
        {done ? (
          <div className="flex flex-col gap-3">
            <Alert variant="success">
              تم تسجيل طلبك. يمكنك استخدام الباقة في حجوزاتك من الآن، ويُدفع المبلغ في العيادة.
            </Alert>
            <Button onClick={onClose}>إغلاق</Button>
          </div>
        ) : !canRequest ? (
          <div className="flex flex-col gap-3">
            <p className="font-sans text-sm text-text/70">سجّل دخولك كمريض لطلب الباقة.</p>
            <Link
              href={loginHref}
              className="block w-full rounded-xl bg-primary py-3 text-center font-medium text-white hover:opacity-90"
            >
              تسجيل الدخول
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {pkg.terms && (
              <p className="rounded-xl bg-muted px-3 py-2 font-sans text-xs text-text/70">
                الشروط: {pkg.terms}
              </p>
            )}
            {pkg.branches.length > 1 && (
              <label className="flex flex-col gap-1.5 font-sans text-sm text-text">
                الفرع (تُستخدم الباقة فيه فقط)
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="h-10 rounded-lg border border-border bg-surface px-3"
                >
                  {pkg.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {error && <Alert variant="destructive">{error}</Alert>}
            <Button
              loading={isPending}
              onClick={() =>
                startTransition(async () => {
                  setError("");
                  const res = await requestMyPackageAction(pkg.id, branchId);
                  if (res.ok) {
                    setDone(true);
                    toast.success("تم طلب الباقة");
                  } else setError(res.error ?? "تعذّر طلب الباقة");
                })
              }
            >
              تأكيد طلب الباقة
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
