import { cn } from "@/lib/utils";
import { applySource, type SiteDoctor } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import { counted, ui } from "@/lib/site/text";
import { BookDoctorButton } from "../booking-actions";
import { Filter } from "../switcher";
import {
  Band,
  Container,
  EmptyNote,
  Head,
  Monogram,
  Onward,
  Photo,
  rv,
  tx,
  type SiteCtx,
} from "../primitives";

// The clinic's people: its doctors, its specialties, and what patients say.

// ─── Doctors ─────────────────────────────────────────────────────────────────

interface DoctorsProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"doctors">;
  variant: string;
}

const BOOK_LINK =
  "text-sm font-semibold text-brand underline decoration-brand/30 underline-offset-[6px] transition-colors hover:decoration-brand";

function Book({
  ctx,
  doctor,
  className,
}: {
  ctx: SiteCtx;
  doctor: SiteDoctor;
  className?: string;
}) {
  return (
    <BookDoctorButton
      doctor={{ id: doctor.id, ...doctor.booking, photo: doctor.photoUrl }}
      className={cn(BOOK_LINK, className)}
    >
      {ui("bookShort", ctx.locale)}
    </BookDoctorButton>
  );
}

function DoctorCard({ ctx, doctor }: { ctx: SiteCtx; doctor: SiteDoctor }) {
  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)] bg-surface">
        {doctor.photoUrl ? (
          <Photo
            src={doctor.photoUrl}
            alt={doctor.displayName}
            sizes="(min-width:1024px) 22vw, (min-width:640px) 30vw, 46vw"
            className="transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <Monogram name={doctor.name} className="text-[4.5rem] font-medium" />
        )}
      </div>
      <h3 className="site-display mt-4 text-[1.1rem] font-semibold leading-snug text-heading">
        {doctor.displayName}
      </h3>
      {doctor.subtitle && <p className="text-sm text-muted-ink">{doctor.subtitle}</p>}
      <Book ctx={ctx} doctor={doctor} className="mt-2 self-start" />
    </article>
  );
}

/** The grid card of a clinic that has no doctor photos yet: a nameplate. */
function DoctorPlate({ ctx, doctor }: { ctx: SiteCtx; doctor: SiteDoctor }) {
  return (
    <article className="flex h-full flex-col rounded-[var(--radius)] border border-line bg-surface p-5">
      <div className="h-12 w-12 overflow-hidden rounded-full">
        <Monogram name={doctor.name} className="text-xl font-semibold" />
      </div>
      <h3 className="site-display mt-4 text-[1.1rem] font-semibold leading-snug text-heading">
        {doctor.displayName}
      </h3>
      {doctor.subtitle && <p className="mt-0.5 text-sm text-muted-ink">{doctor.subtitle}</p>}
      <div className="mt-auto pt-4">
        <Book ctx={ctx} doctor={doctor} />
      </div>
    </article>
  );
}

function DoctorRow({ ctx, doctor }: { ctx: SiteCtx; doctor: SiteDoctor }) {
  return (
    <article className="flex items-center gap-4 border-b border-line py-4">
      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
        {doctor.photoUrl ? (
          <Photo src={doctor.photoUrl} alt="" sizes="48px" />
        ) : (
          <Monogram name={doctor.name} className="text-lg font-semibold" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium text-heading">{doctor.displayName}</h3>
        {doctor.subtitle && <p className="truncate text-sm text-muted-ink">{doctor.subtitle}</p>}
      </div>
      <Book ctx={ctx} doctor={doctor} />
    </article>
  );
}

export function DoctorsSection({ ctx, section, props, variant }: DoctorsProps) {
  const doctors = applySource(ctx.data.doctors, props.source);
  if (doctors.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>لا يوجد أطباء مفعّلون لعرضهم في هذا القسم.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  const specialties = ctx.data.specialties.filter((s) =>
    doctors.some((d) => d.specialtyId === s.id)
  );
  const roster = variant === "roster";
  // Portrait tiles need portraits; without any, the grid shows nameplates.
  const plates = !roster && !doctors.some((d) => d.photoUrl);
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
        <Filter
          label={ui("specialties", ctx.locale)}
          allLabel={ui("all", ctx.locale)}
          options={
            props.filter
              ? specialties.map((s) => ({ key: s.id, label: s.name, count: s.count }))
              : []
          }
          items={doctors.map((d) => ({
            group: d.specialtyId,
            node: roster ? (
              <DoctorRow ctx={ctx} doctor={d} />
            ) : plates ? (
              <DoctorPlate ctx={ctx} doctor={d} />
            ) : (
              <DoctorCard ctx={ctx} doctor={d} />
            ),
          }))}
          listClassName="site-scroll-x -mx-5 mb-8 gap-2 px-5 sm:mx-0 sm:flex-wrap sm:px-0"
          chipClassName="shrink-0 whitespace-nowrap rounded-[var(--site-btn-radius)] border px-4 py-2 text-[0.95rem] font-medium transition-colors"
          activeClassName="border-primary bg-primary text-primary-foreground"
          inactiveClassName="border-line text-text hover:border-heading/40"
          gridClassName={
            roster
              ? "grid gap-x-12 border-t border-heading/80 sm:grid-cols-2 lg:grid-cols-3"
              : plates
                ? "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
                : "grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4"
          }
        />
      </Container>
    </Band>
  );
}

// ─── Specialties ─────────────────────────────────────────────────────────────

interface SpecialtiesProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"specialties">;
  variant: string;
}

export function SpecialtiesSection({ ctx, section, props, variant }: SpecialtiesProps) {
  const { specialties } = ctx.data;
  if (specialties.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>لم تُحدَّد تخصصات لأطباء هذه العيادة بعد.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  const doctorsId = ctx.doc.sections.find((s) => s.type === "doctors" && !s.hidden)?.id;
  const href = doctorsId ? `#${doctorsId}` : "#book";
  const count = (n: number) => counted("doctor", n, ctx.locale);

  if (variant === "chips") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} />
          <ul className="flex flex-wrap gap-3">
            {specialties.map((s, i) => (
              <li key={s.id} {...rv(section, "fade", Math.min(i, 8))}>
                <a
                  href={href}
                  className="inline-flex items-baseline gap-2.5 rounded-[var(--site-btn-radius)] border border-line px-5 py-2.5 transition-colors hover:border-heading/50 hover:bg-tint"
                >
                  <span className="site-display font-medium text-heading">{s.name}</span>
                  <span className="text-sm tabular-nums text-muted-ink">{s.count}</span>
                </a>
              </li>
            ))}
          </ul>
        </Container>
      </Band>
    );
  }

  // board: a grid of signs, lines between them.
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
        {/* Cells draw their own end and bottom lines; the frame clips the outer ones. */}
        <div className="overflow-hidden rounded-[var(--radius)] border border-line">
          <ul className="-mb-px -me-px grid sm:grid-cols-2 lg:grid-cols-3">
            {specialties.map((s, i) => (
              <li
                key={s.id}
                {...rv(section, "fade", Math.min(i, 8))}
                className="border-b border-e border-line"
              >
                <a
                  href={href}
                  className="group flex h-full items-center justify-between gap-4 px-6 py-6 transition-colors hover:bg-tint"
                >
                  <span>
                    <span className="site-display block text-[1.2rem] font-semibold leading-snug text-heading">
                      {s.name}
                    </span>
                    <span className="text-sm text-muted-ink">{count(s.count)}</span>
                  </span>
                  <Onward
                    dir={ctx.dir}
                    className="text-brand transition-transform duration-300 ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Band>
  );
}

// ─── Testimonials ────────────────────────────────────────────────────────────

interface TestimonialsProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"testimonials">;
  variant: string;
}

interface Quote {
  key: string;
  name: string;
  note: string;
  quote: string;
}

function quotesOf({ ctx, props }: Pick<TestimonialsProps, "ctx" | "props">): Quote[] {
  if (props.content === "custom") {
    return props.items
      .map((item, i) => ({
        key: `custom-${i}`,
        name: item.name,
        note: tx(ctx, item.note),
        quote: tx(ctx, item.quote),
      }))
      .filter((q) => q.quote);
  }
  return applySource(ctx.data.testimonials, props.source).map((t) => ({
    key: t.id,
    name: t.name,
    note: t.note,
    quote: t.quote,
  }));
}

function Byline({ quote, className }: { quote: Quote; className?: string }) {
  return (
    <footer className={cn("text-sm", className)}>
      <cite className="font-semibold not-italic text-heading">{quote.name}</cite>
      {quote.note && <span className="ms-2 text-muted-ink">{quote.note}</span>}
    </footer>
  );
}

export function TestimonialsSection({ ctx, section, props, variant }: TestimonialsProps) {
  const quotes = quotesOf({ ctx, props });
  if (quotes.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>أضف آراء المرضى من تبويب «المحتوى» لتظهر في هذا القسم.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }

  if (variant === "wall") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} />
          <div className="gap-5 sm:columns-2 lg:columns-3">
            {quotes.map((q, i) => (
              <blockquote
                key={q.key}
                {...rv(section, "rise", Math.min(i, 5))}
                className="mb-5 break-inside-avoid rounded-[var(--radius)] bg-surface p-6"
              >
                <p className="text-text">{q.quote}</p>
                <Byline quote={q} className="mt-5" />
              </blockquote>
            ))}
          </div>
        </Container>
      </Band>
    );
  }

  // quotes: one voice set large, the others beside it.
  const [lead, ...rest] = quotes;
  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-16">
          <blockquote {...rv(section, "fade")} className="border-s-2 border-accent ps-6 lg:ps-9">
            <p className="site-display text-[clamp(1.35rem,1.05rem+1.3vw,2.1rem)] font-medium leading-[1.75] text-heading ltr:leading-[1.4]">
              {lead.quote}
            </p>
            <Byline quote={lead} className="mt-7" />
          </blockquote>
          {rest.length > 0 && (
            <ul className="flex flex-col">
              {rest.slice(0, 3).map((q, i) => (
                <li
                  key={q.key}
                  {...rv(section, "fade", i + 1)}
                  className="border-t border-line py-6 first:border-t-0 first:pt-0"
                >
                  <blockquote>
                    <p className="text-[0.975rem] text-text/90">{q.quote}</p>
                    <Byline quote={q} className="mt-3" />
                  </blockquote>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </Band>
  );
}
