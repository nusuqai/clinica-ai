import { MapPin, Phone, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { applySource, telHref, whatsappHref, type SiteBranch, type SiteFaq } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import {
  WEEK_ORDER,
  countNoun,
  dayName,
  formatNumber,
  formatTime,
  todayKey,
  ui,
} from "@/lib/site/text";
import { Switcher } from "../switcher";
import {
  Band,
  Buttons,
  Container,
  EmptyNote,
  Head,
  buttonHref,
  rv,
  tx,
  type SiteCtx,
} from "../primitives";

// Facts about the clinic: its numbers, the questions patients ask, where it is
// and when it is open, and the closing call to action.

// ─── Stats ───────────────────────────────────────────────────────────────────

interface StatsProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"stats">;
  variant: string;
}

/** Numbers counted from the clinic's own data; small ones are left out. */
function countedStats(ctx: SiteCtx): { value: string; label: string }[] {
  const { counts, soloDoctor, clinic } = ctx.data;
  const { locale } = ctx;
  const n = (v: number) => formatNumber(v, locale);
  const out: { value: string; label: string }[] = [];
  if (soloDoctor?.years)
    out.push({
      value: `${n(soloDoctor.years)}+`,
      label: countNoun("year", soloDoctor.years, locale),
    });
  if (clinic.kind === "CENTER" && counts.doctors > 1)
    out.push({ value: n(counts.doctors), label: countNoun("doctor", counts.doctors, locale) });
  if (counts.services > 3)
    out.push({ value: n(counts.services), label: countNoun("service", counts.services, locale) });
  if (counts.branches > 1)
    out.push({ value: n(counts.branches), label: countNoun("branch", counts.branches, locale) });
  if (counts.visits >= 100) {
    const rounded = Math.floor(counts.visits / 50) * 50;
    out.push({ value: `${n(rounded)}+`, label: countNoun("visit", rounded, locale) });
  }
  return out;
}

export function StatsSection({ ctx, section, props, variant }: StatsProps) {
  const items =
    props.content === "custom"
      ? props.items.map((i) => ({ value: i.value, label: tx(ctx, i.label) })).filter((i) => i.value)
      : countedStats(ctx);
  if (items.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>
            لا توجد أرقام كافية بعد. يمكنك كتابة الأرقام يدوياً من المحرر.
          </EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  const title = tx(ctx, props.title);

  if (variant === "figures") {
    return (
      <Band section={section}>
        <Container>
          {title && (
            <h2 {...rv(section, "fade")} className="site-h3 mb-8 text-brand">
              {title}
            </h2>
          )}
          <dl
            className={cn(
              "grid grid-cols-2 gap-x-8 gap-y-10",
              items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
            )}
          >
            {items.map((item, i) => (
              <div
                key={i}
                {...rv(section, "rise", i)}
                className="flex flex-col-reverse border-t border-heading/80 pt-5"
              >
                <dt className="mt-1 text-muted-ink">{item.label}</dt>
                <dd className="site-display text-[clamp(2.6rem,1.6rem+4vw,4.5rem)] font-semibold tabular-nums leading-none text-heading">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </Band>
    );
  }

  return (
    <Band section={section} className="!py-10 lg:!py-12">
      <Container>
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-6">
          {title && <h2 className="site-display text-lg font-semibold text-heading">{title}</h2>}
          <dl className="flex flex-1 flex-wrap items-baseline justify-between gap-x-10 gap-y-6">
            {items.map((item, i) => (
              <div
                key={i}
                {...rv(section, "fade", i)}
                className="flex flex-row-reverse items-baseline gap-3"
              >
                <dt className="text-muted-ink">{item.label}</dt>
                <dd className="site-display text-[2.1rem] font-semibold tabular-nums leading-none text-heading">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </Container>
    </Band>
  );
}

// ─── FAQ ─────────────────────────────────────────────────────────────────────

interface FaqProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"faq">;
  variant: string;
}

/** The questions a FAQ section shows; also read by the page's FAQ structured data. */
export function faqItems(ctx: SiteCtx, props: SectionProps<"faq">): SiteFaq[] {
  if (props.content === "custom") {
    return props.items
      .map((item, i) => ({ id: `custom-${i}`, question: tx(ctx, item.q), answer: tx(ctx, item.a) }))
      .filter((f) => f.question && f.answer);
  }
  return applySource(ctx.data.faqs, props.source);
}

function Accordion({ section, items }: { section: SiteSection; items: SiteFaq[] }) {
  return (
    <div className="border-t border-heading/80">
      {items.map((item, i) => (
        <details
          key={item.id}
          {...rv(section, "fade", Math.min(i, 6))}
          className="border-b border-line"
        >
          <summary className="flex items-center justify-between gap-6 py-5">
            <h3 className="site-display text-[1.1rem] font-medium leading-snug text-heading">
              {item.question}
            </h3>
            <Plus aria-hidden="true" className="site-plus h-5 w-5 shrink-0 text-brand" />
          </summary>
          <p className="max-w-3xl whitespace-pre-line pb-6 text-muted-ink">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function FaqSection({ ctx, section, props, variant }: FaqProps) {
  const items = faqItems(ctx, props);
  if (items.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>
            أضف الأسئلة الشائعة من تبويب «المحتوى» لتظهر في هذا القسم.
          </EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  if (variant === "split") {
    return (
      <Band section={section}>
        <Container>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
            <Head
              ctx={ctx}
              section={section}
              title={props.title}
              text={props.text}
              className="!mb-0 lg:sticky lg:top-28 lg:self-start"
            />
            <Accordion section={section} items={items} />
          </div>
        </Container>
      </Band>
    );
  }
  return (
    <Band section={section}>
      <Container className="max-w-[54rem]">
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="center" />
        <Accordion section={section} items={items} />
      </Container>
    </Band>
  );
}

// ─── Branches ────────────────────────────────────────────────────────────────

interface BranchesProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"branches">;
  variant: string;
}

function Hours({
  ctx,
  branch,
  className,
}: {
  ctx: SiteCtx;
  branch: SiteBranch;
  className?: string;
}) {
  const today = todayKey(ctx.data.clinic.timezone);
  const week = WEEK_ORDER.flatMap((day) => {
    const row = branch.hours.find((h) => h.day === day);
    return row ? [row] : [];
  });
  if (week.length === 0) return null;
  return (
    <ul className={cn("text-[0.95rem]", className)}>
      {week.map((h) => (
        <li
          key={h.day}
          className={cn(
            "flex items-baseline justify-between gap-6 border-t border-line py-2 first:border-t-0",
            h.day === today ? "font-semibold text-heading" : "text-text/85"
          )}
        >
          <span>{dayName(h.day, ctx.locale)}</span>
          <span className="tabular-nums">
            {h.closed || !h.open
              ? ui("closed", ctx.locale)
              : `${formatTime(h.open, ctx.locale)} – ${formatTime(h.close, ctx.locale)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Lines({ ctx, branch }: { ctx: SiteCtx; branch: SiteBranch }) {
  return (
    <div className="flex flex-col gap-3 text-[0.95rem]">
      {branch.address && (
        <p className="flex gap-2.5">
          <MapPin aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0 text-brand" />
          <span>
            {branch.address}
            {branch.landmark && (
              <span className="block text-sm text-muted-ink">{branch.landmark}</span>
            )}
          </span>
        </p>
      )}
      {branch.phones.map((p) => (
        <a
          key={p.number}
          href={p.type === "WHATSAPP" ? whatsappHref(p.number) : telHref(p.number)}
          className="flex items-center gap-2.5 text-heading hover:text-brand"
        >
          <Phone aria-hidden="true" className="h-4 w-4 shrink-0 text-brand" />
          <span dir="ltr" className="font-medium tabular-nums">
            {p.number}
          </span>
          <span className="text-sm text-muted-ink">
            {p.label || (p.type === "WHATSAPP" ? ui("whatsapp", ctx.locale) : "")}
          </span>
        </a>
      ))}
    </div>
  );
}

function Directions({
  ctx,
  branch,
  className,
}: {
  ctx: SiteCtx;
  branch: SiteBranch;
  className?: string;
}) {
  const href =
    branch.mapsUrl ??
    (branch.latitude != null && branch.longitude != null
      ? `https://www.google.com/maps?q=${branch.latitude},${branch.longitude}`
      : null);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "site-btn border border-line text-heading hover:border-heading/40 hover:bg-tint",
        className
      )}
      data-size="sm"
    >
      {ui("directions", ctx.locale)}
    </a>
  );
}

export function BranchesSection({ ctx, section, props, variant }: BranchesProps) {
  const branches = applySource(ctx.data.branches, props.source);
  if (branches.length === 0) return null;

  const detail = (branch: SiteBranch): ReactNode => (
    <div className="grid gap-8 rounded-[var(--radius)] bg-surface p-7 lg:grid-cols-2 lg:gap-12 lg:p-10">
      <div className="flex flex-col gap-6">
        <h3 className="site-h3">{branch.name}</h3>
        <Lines ctx={ctx} branch={branch} />
        {branch.directions && <p className="text-sm text-muted-ink">{branch.directions}</p>}
        {branch.hasParking && <p className="text-sm text-muted-ink">{ui("parking", ctx.locale)}</p>}
        <Directions ctx={ctx} branch={branch} className="self-start" />
      </div>
      {props.showHours && branch.hours.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium text-brand">{ui("hours", ctx.locale)}</p>
          <Hours ctx={ctx} branch={branch} />
        </div>
      )}
    </div>
  );

  // finder: pick a branch from the list, read its details beside it. A clinic
  // with one branch simply shows that branch.
  if (variant === "finder") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
          {branches.length === 1 ? (
            detail(branches[0])
          ) : (
            <Switcher
              label={tx(ctx, props.title) || ui("branches", ctx.locale)}
              className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] lg:gap-10"
              tabs={branches.map((b) => b.name)}
              panels={branches.map(detail)}
              listClassName="site-scroll-x -mx-5 gap-2 px-5 sm:mx-0 sm:px-0 lg:flex-col lg:gap-0 lg:border-t lg:border-heading/80"
              tabClassName="site-display shrink-0 whitespace-nowrap rounded-[var(--site-btn-radius)] border px-4 py-2 text-start text-[1.05rem] font-medium transition-colors lg:whitespace-normal lg:rounded-none lg:border-x-0 lg:border-b lg:border-t-0 lg:border-line lg:px-1 lg:py-4"
              activeClassName="border-primary bg-primary text-primary-foreground lg:bg-transparent lg:text-brand lg:border-b-brand"
              inactiveClassName="border-line text-heading hover:text-brand"
            />
          )}
        </Container>
      </Band>
    );
  }

  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
        <ul
          className={cn(
            "grid gap-5",
            branches.length > 1 && "md:grid-cols-2",
            branches.length > 2 && "lg:grid-cols-3"
          )}
        >
          {branches.map((branch, i) => (
            <li
              key={branch.id}
              {...rv(section, "rise", Math.min(i, 5))}
              className="flex flex-col gap-5 rounded-[var(--radius)] bg-surface p-7"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="site-h3">{branch.name}</h3>
                {branch.isMain && branches.length > 1 && (
                  <span className="shrink-0 text-sm text-brand">
                    {ui("mainBranch", ctx.locale)}
                  </span>
                )}
              </div>
              <Lines ctx={ctx} branch={branch} />
              {props.showHours && branch.hours.length > 0 && (
                <details className="text-[0.95rem]">
                  <summary className="flex items-center justify-between gap-4 border-t border-line pt-4 font-medium text-heading">
                    {ui("hours", ctx.locale)}
                    <Plus aria-hidden="true" className="site-plus h-4 w-4 text-brand" />
                  </summary>
                  <Hours ctx={ctx} branch={branch} className="mt-3" />
                </details>
              )}
              <Directions ctx={ctx} branch={branch} className="mt-auto self-start" />
            </li>
          ))}
        </ul>
      </Container>
    </Band>
  );
}

// ─── Call to action ──────────────────────────────────────────────────────────

interface CtaProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"cta">;
  variant: string;
}

export function CtaSection({ ctx, section, props, variant }: CtaProps) {
  const title = tx(ctx, props.title);
  const text = tx(ctx, props.text);
  // A call to action whose buttons lead nowhere (no WhatsApp or phone number
  // on the clinic yet) is not shown.
  const usable = props.buttons.some((b) => buttonHref(ctx, b));
  if (!usable || (!title && !text)) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>
            يظهر هذا القسم عند وجود عنوان له وزر يعمل: أضف رقم واتساب أو هاتف للعيادة، أو غيّر
            الأزرار من المحرر.
          </EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  const body = (
    <>
      <div className="max-w-2xl">
        {title && <h2 className="site-h2">{title}</h2>}
        {text && <p className="site-lead mt-4 text-muted-ink">{text}</p>}
      </div>
      <Buttons ctx={ctx} buttons={props.buttons} className="shrink-0" />
    </>
  );
  if (variant === "card") {
    // The card carries its own tone, so it reads as a block inside the page.
    return (
      <section id={section.id} className="site-section">
        <Container>
          <div
            {...rv(section, "rise")}
            data-tone={section.tone === "canvas" ? "tint" : section.tone}
            className="flex flex-col gap-8 rounded-[calc(var(--radius)*1.6)] bg-background p-8 text-text lg:flex-row lg:items-center lg:justify-between lg:p-14"
          >
            {body}
          </div>
        </Container>
      </section>
    );
  }
  return (
    <Band section={section}>
      <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        {body}
      </Container>
    </Band>
  );
}
