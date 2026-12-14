import { MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { telHref } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import { WEEK_ORDER, counted, dayName, formatTime, openState, todayKey, ui } from "@/lib/site/text";
import {
  Band,
  Buttons,
  Container,
  Monogram,
  Onward,
  Photo,
  rv,
  tx,
  type SiteCtx,
} from "../primitives";

// The first screen of a clinic's site. Four layouts over the same content
// (headline, text, buttons, image, facts), each led by something taken from
// the clinic's own data rather than a stock picture:
//   index     — the service categories as a large index
//   directory — a lobby-style board of specialties
//   portrait  — the doctor, as a nameplate
//   slip      — today's opening hours and the address, as an appointment slip

interface Props {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"hero">;
  variant: string;
}

const firstOf = (ctx: SiteCtx, type: SiteSection["type"]) =>
  ctx.doc.sections.find((s) => s.type === type && !s.hidden)?.id ?? null;

function Facts({
  ctx,
  section,
  facts,
  className,
}: Pick<Props, "ctx" | "section"> & { facts: Props["props"]["facts"]; className?: string }) {
  const items = facts
    .map((f) => ({ value: tx(ctx, f.value), label: tx(ctx, f.label) }))
    .filter((f) => f.value);
  if (items.length === 0) return null;
  return (
    <dl {...rv(section, "fade", 3)} className={cn("flex flex-wrap gap-x-10 gap-y-5", className)}>
      {items.map((f, i) => (
        <div key={i} className="flex flex-col-reverse">
          <dt className="text-sm text-muted-ink">{f.label}</dt>
          <dd className="site-display text-[1.65rem] font-semibold leading-tight text-heading">
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Copy({
  ctx,
  section,
  props,
  kicker,
  className,
}: Omit<Props, "variant"> & { kicker?: string; className?: string }) {
  const k = kicker ?? tx(ctx, props.kicker);
  const text = tx(ctx, props.text);
  return (
    <div className={className}>
      {k && (
        <p {...rv(section, "fade")} className="mb-5 font-medium text-brand">
          {k}
        </p>
      )}
      <h1 {...rv(section, "unveil")} className="site-h1">
        {tx(ctx, props.title) || ctx.data.clinic.name}
      </h1>
      {text && (
        <p {...rv(section, "fade", 1)} className="site-lead mt-6 max-w-xl text-muted-ink">
          {text}
        </p>
      )}
      <div {...rv(section, "fade", 2)}>
        <Buttons ctx={ctx} buttons={props.buttons} className="mt-9" />
      </div>
    </div>
  );
}

/** Rows of a clinic's own records that lead into the page: name, count, arrow. */
interface IndexRow {
  key: string;
  label: string;
  note: string;
  href: string;
}

function indexRows(ctx: SiteCtx, prefer: "categories" | "specialties"): IndexRow[] {
  const { data, locale } = ctx;
  const services = firstOf(ctx, "services");
  const doctors = firstOf(ctx, "doctors");
  const branches = firstOf(ctx, "branches");
  const byCategory: IndexRow[] =
    services && data.categories.length > 1
      ? data.categories.map((c) => ({
          key: c.id,
          label: c.name,
          note: counted(
            "service",
            data.services.filter((s) => s.categoryId === c.id).length,
            locale
          ),
          href: `#${services}`,
        }))
      : [];
  const bySpecialty: IndexRow[] =
    doctors && data.specialties.length > 1
      ? data.specialties.map((s) => ({
          key: s.id,
          label: s.name,
          note: counted("doctor", s.count, locale),
          href: `#${doctors}`,
        }))
      : [];
  const byService: IndexRow[] = services
    ? data.services.map((s) => ({
        key: s.id,
        label: s.name,
        note: data.showPrices && s.price.amount ? s.price.text : "",
        href: `#${services}`,
      }))
    : [];
  const byBranch: IndexRow[] = branches
    ? data.branches.map((b) => ({ key: b.id, label: b.name, note: "", href: `#${branches}` }))
    : [];
  const order =
    prefer === "specialties"
      ? [bySpecialty, byCategory, byBranch, byService]
      : [byCategory, bySpecialty, byService, byBranch];
  return (
    order.find((rows) => rows.length > 1) ??
    order.find((rows) => rows.length > 0) ??
    []
  ).slice(0, 6);
}

// ─── index ───────────────────────────────────────────────────────────────────

function HeroIndex({ ctx, section, props }: Omit<Props, "variant">) {
  const rows = indexRows(ctx, "categories");
  return (
    <Band section={section} className="overflow-hidden">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end lg:gap-10">
          <Copy
            ctx={ctx}
            section={section}
            props={props}
            className={rows.length || props.image ? "lg:col-span-7" : "lg:col-span-9"}
          />
          {props.image ? (
            <div
              {...rv(section, "unveil", 1)}
              className="relative aspect-[4/5] overflow-hidden rounded-t-full lg:col-span-5"
            >
              <Photo
                src={props.image.url}
                alt={tx(ctx, props.image.alt)}
                sizes="(min-width:1024px) 38vw, 100vw"
                priority
              />
            </div>
          ) : (
            rows.length > 0 && (
              <nav aria-label={ui("services", ctx.locale)} className="lg:col-span-5">
                <ul className="border-t border-heading/80">
                  {rows.map((row, i) => (
                    <li key={row.key} {...rv(section, "rise", i + 1)}>
                      <a
                        href={row.href}
                        className="group flex items-baseline justify-between gap-4 border-b border-line py-4 transition-colors hover:border-heading/60"
                      >
                        <span className="site-display text-[1.55rem] font-medium leading-snug text-heading">
                          {row.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-3 text-sm text-muted-ink">
                          {row.note}
                          <Onward
                            dir={ctx.dir}
                            className="translate-x-0 text-brand opacity-0 transition-all duration-300 group-hover:opacity-100 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                          />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )
          )}
        </div>
        <Facts
          ctx={ctx}
          section={section}
          facts={props.facts}
          className="mt-14 border-t border-line pt-7"
        />
      </Container>
    </Band>
  );
}

// ─── directory ───────────────────────────────────────────────────────────────

function HeroDirectory({ ctx, section, props }: Omit<Props, "variant">) {
  const rows = indexRows(ctx, "specialties");
  const { data, locale } = ctx;
  const boardTitle =
    data.specialties.length > 1 && firstOf(ctx, "doctors")
      ? ui("specialties", locale)
      : data.categories.length > 1
        ? ui("services", locale)
        : ui("branches", locale);
  return (
    <Band section={section}>
      <Container>
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <Copy ctx={ctx} section={section} props={props} />
            <Facts ctx={ctx} section={section} facts={props.facts} className="mt-10" />
          </div>
          {props.image && rows.length === 0 ? (
            <div
              {...rv(section, "unveil", 1)}
              className="relative aspect-[5/4] overflow-hidden rounded-[var(--radius)]"
            >
              <Photo
                src={props.image.url}
                alt={tx(ctx, props.image.alt)}
                sizes="(min-width:1024px) 45vw, 100vw"
                priority
              />
            </div>
          ) : (
            rows.length > 0 && (
              // The board: a block in the site's strongest colour, like the
              // directory sign in a clinic's lobby.
              <div
                {...rv(section, "rise", 1)}
                data-tone="inverse"
                className="rounded-[var(--radius)] bg-background p-2 text-text shadow-[0_30px_60px_-30px_rgb(var(--ink)/0.45)]"
              >
                <div className="flex items-baseline justify-between gap-4 px-5 pb-3 pt-4">
                  <p className="site-display text-lg font-semibold text-heading">{boardTitle}</p>
                  {data.branches.length > 1 && (
                    <p className="text-sm text-muted-ink">
                      {counted("branch", data.branches.length, locale)}
                    </p>
                  )}
                </div>
                <ul>
                  {rows.map((row) => (
                    <li key={row.key}>
                      <a
                        href={row.href}
                        className="group flex items-center justify-between gap-4 rounded-[calc(var(--radius)*0.6)] px-5 py-3.5 transition-colors hover:bg-surface"
                      >
                        <span className="site-display text-[1.15rem] font-medium text-heading">
                          {row.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-3 text-sm text-muted-ink">
                          {row.note}
                          <Onward dir={ctx.dir} className="text-accent" />
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                {data.callNumber && (
                  <a
                    href={telHref(data.callNumber)}
                    className="mt-2 flex items-center justify-between gap-4 rounded-[calc(var(--radius)*0.6)] bg-surface px-5 py-3.5 text-sm text-text"
                  >
                    <span className="flex items-center gap-2.5">
                      <Phone aria-hidden="true" className="h-4 w-4 text-accent" />
                      {ui("call", locale)}
                    </span>
                    <span dir="ltr" className="font-medium tabular-nums text-heading">
                      {data.callNumber}
                    </span>
                  </a>
                )}
              </div>
            )
          )}
        </div>
      </Container>
    </Band>
  );
}

// ─── portrait ────────────────────────────────────────────────────────────────

function HeroPortrait({ ctx, section, props }: Omit<Props, "variant">) {
  const doctor = ctx.data.soloDoctor;
  const photo = props.image?.url ?? doctor?.photoUrl ?? null;
  const name = doctor?.displayName ?? ctx.data.clinic.name;
  const kicker = tx(ctx, props.kicker) || doctor?.subtitle || "";
  return (
    <Band section={section}>
      <Container>
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="lg:col-span-7">
            <Copy ctx={ctx} section={section} props={props} kicker={kicker} />
            <Facts
              ctx={ctx}
              section={section}
              facts={props.facts}
              className="mt-12 border-t border-line pt-7"
            />
          </div>
          <figure {...rv(section, "unveil", 1)} className="lg:col-span-5">
            {/* A plate: the frame, then a second hairline set inside it. */}
            <div className="relative aspect-[4/5] overflow-hidden border border-line bg-surface">
              {photo ? (
                <Photo
                  src={photo}
                  alt={tx(ctx, props.image?.alt) || name}
                  sizes="(min-width:1024px) 38vw, 100vw"
                  priority
                />
              ) : (
                <Monogram
                  name={name}
                  className="bg-surface text-[clamp(7rem,22vw,13rem)] font-light text-accent"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 border border-accent/50"
              />
            </div>
            {doctor && (
              <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm">
                <span className="site-display font-medium text-heading">{name}</span>
                <span className="text-muted-ink">{doctor.subtitle}</span>
              </figcaption>
            )}
          </figure>
        </div>
      </Container>
    </Band>
  );
}

// ─── slip ────────────────────────────────────────────────────────────────────

function HeroSlip({ ctx, section, props }: Omit<Props, "variant">) {
  const { data, locale } = ctx;
  const branch = data.branches.find((b) => b.isMain) ?? data.branches[0] ?? null;
  const hours = branch?.hours ?? [];
  const today = todayKey(data.clinic.timezone);
  const state = hours.length ? openState(hours, data.clinic.timezone) : null;
  const phone = branch?.phones[0]?.number ?? data.callNumber;
  const week = WEEK_ORDER.flatMap((day) => {
    const row = hours.find((h) => h.day === day);
    return row ? [row] : [];
  });
  return (
    <Band section={section} className="overflow-hidden">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div className="lg:col-span-7">
            <Copy ctx={ctx} section={section} props={props} />
            <Facts ctx={ctx} section={section} facts={props.facts} className="mt-10" />
          </div>
          {branch && (
            // The slip: what a patient needs before leaving home — is the
            // clinic open, until when, and where it is.
            <aside
              {...rv(section, "rise", 1)}
              className="relative lg:col-span-5 ltr:lg:rotate-[1.5deg] rtl:lg:-rotate-[1.5deg]"
            >
              <div className="rounded-[calc(var(--radius)*1.15)] border border-line bg-surface shadow-[0_30px_60px_-34px_rgb(var(--ink)/0.5)]">
                <div className="flex items-center justify-between gap-4 px-6 pb-5 pt-6">
                  <p className="site-display text-lg font-semibold text-heading">
                    {ui(week.length > 0 ? "hours" : "contact", locale)}
                  </p>
                  {state && (
                    <p
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium",
                        state.open ? "bg-accent text-on-accent" : "bg-tint text-heading"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          state.open ? "bg-on-accent" : "bg-muted-ink"
                        )}
                      />
                      {state.open ? ui("openNow", locale) : ui("closedNow", locale)}
                    </p>
                  )}
                </div>
                {week.length > 0 && (
                  <ul className="px-6 text-[0.95rem]">
                    {week.map((h) => (
                      <li
                        key={h.day}
                        className={cn(
                          "flex items-baseline justify-between gap-4 border-t border-dashed border-line py-2",
                          h.day === today ? "font-semibold text-heading" : "text-text/80"
                        )}
                      >
                        <span>{dayName(h.day, locale)}</span>
                        <span className="tabular-nums">
                          {h.closed || !h.open
                            ? ui("closed", locale)
                            : `${formatTime(h.open, locale)} – ${formatTime(h.close, locale)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {/* The tear line, with a notch punched at each edge. */}
                <div className="relative my-5 border-t-2 border-dashed border-line">
                  <span
                    aria-hidden="true"
                    className="absolute -start-3 -top-3 h-6 w-6 rounded-full border border-line bg-background"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -end-3 -top-3 h-6 w-6 rounded-full border border-line bg-background"
                  />
                </div>
                <div className="flex flex-col gap-3 px-6 pb-6 text-[0.95rem]">
                  {branch.address && (
                    <p className="flex gap-2.5 text-text">
                      <MapPin aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 text-brand" />
                      <span>
                        {branch.address}
                        {branch.landmark && (
                          <span className="block text-sm text-muted-ink">{branch.landmark}</span>
                        )}
                      </span>
                    </p>
                  )}
                  {phone && (
                    <a
                      href={telHref(phone)}
                      className="flex items-center gap-2.5 font-medium text-heading hover:text-brand"
                    >
                      <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-brand" />
                      <span dir="ltr" className="tabular-nums">
                        {phone}
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      </Container>
    </Band>
  );
}

export function HeroSection({ variant, ...rest }: Props) {
  if (variant === "directory") return <HeroDirectory {...rest} />;
  if (variant === "portrait") return <HeroPortrait {...rest} />;
  if (variant === "slip") return <HeroSlip {...rest} />;
  return <HeroIndex {...rest} />;
}
