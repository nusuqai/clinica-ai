import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { applySource, type SitePackage, type SiteService } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import { ui } from "@/lib/site/text";
import { BookServiceButton, RequestPackageButton } from "../booking-actions";
import { Band, Container, EmptyNote, Head, Price, rv, tx, type SiteCtx } from "../primitives";

// Prepaid packages, and the services that have a live offer.

// ─── Packages ────────────────────────────────────────────────────────────────

interface PackagesProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"packages">;
  variant: string;
}

function Request({ ctx, pkg, className }: { ctx: SiteCtx; pkg: SitePackage; className?: string }) {
  return (
    <RequestPackageButton
      pkg={{
        id: pkg.id,
        name: pkg.name,
        categoryName: pkg.categoryName,
        description: pkg.description || null,
        terms: pkg.terms || null,
        includes: pkg.includes,
        price: pkg.priceValue,
        validityDays: pkg.validityDays,
        branches: pkg.branches,
      }}
      canRequest={ctx.viewer.isAuthenticated && ctx.viewer.isPatient}
      loginHref={ctx.hrefs.login}
      className={className}
    >
      {ctx.locale === "ar" ? "اطلب الباقة" : "Request package"}
    </RequestPackageButton>
  );
}

const validity = (ctx: SiteCtx, pkg: SitePackage) =>
  `${ui("validFor", ctx.locale)} ${pkg.validityDays} ${ui("days", ctx.locale)}`;

export function PackagesSection({ ctx, section, props, variant }: PackagesProps) {
  const packages = applySource(ctx.data.packages, props.source);
  if (packages.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>لا توجد باقات مفعّلة لعرضها في هذا القسم.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }

  if (variant === "rows") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
          <ul className="border-t border-heading/80">
            {packages.map((pkg, i) => (
              <li
                key={pkg.id}
                {...rv(section, "fade", Math.min(i, 6))}
                className="grid gap-x-8 gap-y-3 border-b border-line py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)_auto] lg:items-center"
              >
                <div>
                  <h3 className="site-h3">{pkg.name}</h3>
                  <p className="mt-1 text-[0.95rem] text-muted-ink">
                    {pkg.description || pkg.includes.join(ctx.locale === "ar" ? "، " : ", ")}
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  {ctx.data.showPrices && <Price price={pkg.price} size="lg" />}
                  <span className="text-sm text-muted-ink">{validity(ctx, pkg)}</span>
                </div>
                <Request
                  ctx={ctx}
                  pkg={pkg}
                  className="site-btn justify-self-start border border-line text-heading hover:border-heading/40 hover:bg-tint lg:justify-self-end"
                />
              </li>
            ))}
          </ul>
        </Container>
      </Band>
    );
  }

  // tiers: columns under one heavy rule, separated by hairlines — no boxes.
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
        {/* Cells draw their own end and bottom lines; the frame clips the outer ones. */}
        <div className="overflow-hidden border-t border-heading/80">
          <ul
            className={cn(
              "-mb-px -me-px grid sm:grid-cols-2",
              packages.length >= 3 && "lg:grid-cols-3"
            )}
          >
            {packages.map((pkg, i) => (
              <li
                key={pkg.id}
                {...rv(section, "rise", Math.min(i % 3, 3))}
                className="flex flex-col border-b border-e border-line px-1 py-8 sm:px-7"
              >
                <p className="text-sm text-muted-ink">{pkg.categoryName}</p>
                <h3 className="site-h3 mt-1">{pkg.name}</h3>
                {ctx.data.showPrices && <Price price={pkg.price} size="lg" className="mt-4" />}
                <p className="mt-1 text-sm text-muted-ink">{validity(ctx, pkg)}</p>
                {pkg.description && (
                  <p className="mt-4 text-[0.95rem] text-text/85">{pkg.description}</p>
                )}
                <ul className="mt-5 flex flex-col gap-2 text-[0.95rem]">
                  {pkg.includes.map((line, n) => (
                    <li key={n} className="flex gap-2.5">
                      <Check aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 text-brand" />
                      {line}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-7">
                  <Request
                    ctx={ctx}
                    pkg={pkg}
                    className="site-btn bg-primary text-primary-foreground hover:bg-primary/90"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Band>
  );
}

// ─── Offers ──────────────────────────────────────────────────────────────────

interface OffersProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"offers">;
  variant: string;
}

type Offered = SiteService & { offer: NonNullable<SiteService["offer"]> };

export function OffersSection({ ctx, section, props, variant }: OffersProps) {
  const offered = applySource(ctx.data.services, props.source).filter(
    (s): s is Offered => s.offer !== null
  );
  if (offered.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>
            لا توجد عروض سارية الآن. يظهر هذا القسم للزوار عند وجود عرض.
          </EmptyNote>
        </Container>
      </Band>
    ) : null;
  }

  if (variant === "band") {
    // One line that keeps moving; the second copy makes the loop seamless.
    const track = (hidden: boolean) => (
      <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
        {offered.map((s) => (
          <li key={s.id} className="flex items-baseline gap-4 whitespace-nowrap px-8">
            <span className="site-display text-[1.35rem] font-semibold text-heading">{s.name}</span>
            <span className="text-sm text-muted-ink">{s.offer.label}</span>
            <Price price={s.price} offer={s.offer} />
            <span
              aria-hidden="true"
              className="ms-8 h-1.5 w-1.5 self-center rounded-full bg-accent"
            />
          </li>
        ))}
      </ul>
    );
    const title = tx(ctx, props.title);
    return (
      <Band section={section} className="!py-9">
        {title && (
          <Container>
            <h2 className="mb-5 text-sm font-medium text-brand">{title}</h2>
          </Container>
        )}
        <div
          className="overflow-hidden"
          style={{ "--site-marquee-time": `${Math.max(24, offered.length * 7)}s` } as CSSProperties}
        >
          <div className="site-marquee">
            {track(false)}
            {track(true)}
          </div>
        </div>
      </Band>
    );
  }

  // tickets: a coupon per offer — what it is on one side, the price on the stub.
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} />
        <ul className="grid gap-5 lg:grid-cols-2">
          {offered.slice(0, 8).map((s, i) => (
            <li
              key={s.id}
              {...rv(section, "rise", Math.min(i, 4))}
              className="flex overflow-hidden rounded-[var(--radius)] bg-surface"
            >
              <div className="flex min-w-0 flex-1 flex-col justify-center p-6">
                <p className="mb-2 self-start rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-on-accent">
                  {s.offer.label}
                </p>
                <h3 className="site-h3">{s.name}</h3>
                {s.offer.endsOn && (
                  <p className="mt-1 text-sm text-muted-ink">
                    {ui("until", ctx.locale)} {s.offer.endsOn}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-center justify-center gap-2 border-s-2 border-dashed border-line px-6 py-6 text-center">
                {ctx.data.showPrices && (
                  <>
                    <Price price={s.offer.price} size="lg" className="justify-center" />
                    {s.price.amount && (
                      <p className="text-sm text-muted-ink">
                        {ui("instead", ctx.locale)} <s>{s.price.amount}</s>
                      </p>
                    )}
                  </>
                )}
                {s.bookable && (
                  <BookServiceButton
                    service={{ id: s.id, name: s.name }}
                    soloDoctor={ctx.soloBooking}
                    className="text-sm font-semibold text-brand underline decoration-brand/30 underline-offset-[6px] hover:decoration-brand"
                  >
                    {ui("bookShort", ctx.locale)}
                  </BookServiceButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </Band>
  );
}
