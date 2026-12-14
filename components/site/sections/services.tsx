import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { applySource, type SiteService } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import { counted, ui } from "@/lib/site/text";
import { BookServiceButton } from "../booking-actions";
import { Switcher } from "../switcher";
import {
  Band,
  Container,
  EmptyNote,
  Head,
  Monogram,
  Photo,
  Price,
  rv,
  tx,
  type SiteCtx,
} from "../primitives";

// The clinic's services. Three layouts:
//   ledger — a printed price list: category, then name ····· price
//   cards  — a card per service, with its picture when it has one
//   tabs   — one tab per category

interface Props {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"services">;
  variant: string;
}

/** A service as a section shows it: from the catalog, or typed in by hand. */
interface Row {
  key: string;
  name: string;
  description: string;
  category: string;
  imageUrl: string | null;
  /** Catalog services only. */
  service: SiteService | null;
  /** Hand-written price line of a custom item. */
  priceText: string;
}

function rowsOf({ ctx, props }: Pick<Props, "ctx" | "props">): Row[] {
  if (props.content === "custom") {
    return props.items
      .map((item, i) => ({
        key: `custom-${i}`,
        name: tx(ctx, item.title),
        description: tx(ctx, item.text),
        category: "",
        imageUrl: item.image?.url ?? null,
        service: null,
        priceText: tx(ctx, item.price),
      }))
      .filter((r) => r.name);
  }
  return applySource(ctx.data.services, props.source).map((s) => ({
    key: s.id,
    name: s.name,
    description: s.description,
    category: s.categoryName,
    imageUrl: s.imageUrl,
    service: s,
    priceText: "",
  }));
}

function groupByCategory(rows: Row[]): { name: string; rows: Row[] }[] {
  const groups = new Map<string, Row[]>();
  for (const row of rows) groups.set(row.category, [...(groups.get(row.category) ?? []), row]);
  return [...groups.entries()].map(([name, list]) => ({ name, rows: list }));
}

function RowPrice({ ctx, row, size }: { ctx: SiteCtx; row: Row; size?: "md" | "lg" }) {
  if (!ctx.data.showPrices) return null;
  if (row.service) return <Price price={row.service.price} offer={row.service.offer} size={size} />;
  return row.priceText ? (
    <span className="site-display whitespace-nowrap font-semibold text-heading">
      {row.priceText}
    </span>
  ) : null;
}

function Book({
  ctx,
  row,
  show,
  className,
}: {
  ctx: SiteCtx;
  row: Row;
  show: boolean;
  className?: string;
}) {
  if (!show || !row.service?.bookable) return null;
  return (
    <BookServiceButton
      service={{ id: row.service.id, name: row.service.name }}
      soloDoctor={ctx.soloBooking}
      className={cn(
        "whitespace-nowrap text-sm font-semibold text-brand underline decoration-brand/30 underline-offset-[6px] transition-colors hover:decoration-brand",
        className
      )}
    >
      {ui("bookShort", ctx.locale)}
    </BookServiceButton>
  );
}

function OfferMark({ row }: { row: Row }) {
  const offer = row.service?.offer;
  if (!offer) return null;
  return (
    <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-on-accent">
      {offer.label}
    </span>
  );
}

/** Rows past the first `visible` sit behind a native "show more". */
function Collapsible({
  ctx,
  rows,
  visible,
  render,
  className,
  tailClassName,
}: {
  ctx: SiteCtx;
  rows: Row[];
  visible: number;
  render: (row: Row, i: number) => ReactNode;
  className?: string;
  /** Extra classes for the list behind "show more". */
  tailClassName?: string;
}) {
  const head = rows.slice(0, visible);
  const tail = rows.slice(visible);
  return (
    <>
      <ul className={className}>{head.map(render)}</ul>
      {tail.length > 0 && (
        <details className="group">
          <summary className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand">
            <span className="group-open:hidden">
              {ui("more", ctx.locale)} ({tail.length})
            </span>
            <span className="hidden group-open:inline">{ui("less", ctx.locale)}</span>
          </summary>
          <ul className={cn(className, tailClassName)}>{tail.map((row) => render(row, 0))}</ul>
        </details>
      )}
    </>
  );
}

function LedgerRow({
  ctx,
  section,
  row,
  show,
  i,
}: {
  ctx: SiteCtx;
  section: SiteSection;
  row: Row;
  show: boolean;
  i: number;
}) {
  return (
    <li key={row.key} {...rv(section, "fade", Math.min(i, 6))} className="py-3.5">
      <div className="flex items-baseline gap-3">
        <h4 className="font-medium text-heading">{row.name}</h4>
        <OfferMark row={row} />
        <span aria-hidden="true" className="site-leader" />
        <RowPrice ctx={ctx} row={row} />
        <Book ctx={ctx} row={row} show={show} />
      </div>
      {row.description && (
        <p className="mt-1 max-w-2xl text-sm text-muted-ink">{row.description}</p>
      )}
    </li>
  );
}

/** With more categories than this, the ledger folds each one away. */
const LEDGER_OPEN_GROUPS = 4;

function Ledger({ ctx, section, props, rows }: Omit<Props, "variant"> & { rows: Row[] }) {
  const groups = groupByCategory(rows);
  const grouped = groups.length > 1;
  const row = (r: Row, i: number) => (
    <LedgerRow key={r.key} ctx={ctx} section={section} row={r} show={props.showBook} i={i} />
  );

  // A long catalog: one line per category, opened on demand, so the page keeps
  // its length and the price list keeps every service.
  if (groups.length > LEDGER_OPEN_GROUPS) {
    return (
      <div className="border-t border-heading/80">
        {groups.map((group, g) => (
          <details
            key={group.name}
            open={g === 0}
            {...rv(section, "fade", Math.min(g, 8))}
            className="border-b border-line"
          >
            <summary className="flex items-baseline gap-4 py-5">
              <h3 className="site-display text-[1.45rem] font-medium leading-snug text-heading">
                {group.name}
              </h3>
              <span className="text-sm text-muted-ink">
                {counted("service", group.rows.length, ctx.locale)}
              </span>
              <Plus
                aria-hidden="true"
                className="site-plus ms-auto h-5 w-5 shrink-0 self-center text-brand"
              />
            </summary>
            <ul className="pb-6 lg:ps-[25%]">{group.rows.map((r) => row(r, 0))}</ul>
          </details>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12 lg:gap-16">
      {groups.map((group) => (
        <div
          key={group.name}
          className={cn(
            grouped && "grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,8fr)] lg:gap-12"
          )}
        >
          {grouped && (
            <h3
              {...rv(section, "fade")}
              className="site-display border-t border-heading/80 pt-4 text-[1.5rem] font-medium leading-snug text-heading lg:sticky lg:top-28 lg:self-start"
            >
              {group.name}
            </h3>
          )}
          <div className={cn(grouped && "border-t border-line")}>
            <Collapsible ctx={ctx} rows={group.rows} visible={grouped ? 8 : 12} render={row} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Card({
  ctx,
  section,
  row,
  show,
  i,
}: {
  ctx: SiteCtx;
  section: SiteSection;
  row: Row;
  show: boolean;
  i: number;
}) {
  return (
    <li
      key={row.key}
      {...rv(section, "rise", Math.min(i, 5))}
      className="flex flex-col overflow-hidden rounded-[var(--radius)] bg-surface"
    >
      {row.imageUrl ? (
        <div className="relative aspect-[4/3]">
          <Photo
            src={row.imageUrl}
            alt={row.name}
            sizes="(min-width:1024px) 30vw, (min-width:640px) 50vw, 100vw"
          />
        </div>
      ) : (
        <div className="h-20">
          <Monogram name={row.name} className="justify-start px-6 text-4xl font-semibold" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        {row.category && <p className="mb-1.5 text-sm text-muted-ink">{row.category}</p>}
        <h3 className="site-h3">{row.name}</h3>
        {row.description && (
          <p className="mt-2 line-clamp-3 text-[0.95rem] text-muted-ink">{row.description}</p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-6">
          <span className="flex flex-col items-start gap-1.5">
            <OfferMark row={row} />
            <RowPrice ctx={ctx} row={row} />
          </span>
          <Book ctx={ctx} row={row} show={show} />
        </div>
      </div>
    </li>
  );
}

function CompactRow({ ctx, row, show }: { ctx: SiteCtx; row: Row; show: boolean }) {
  return (
    <li key={row.key} className="flex items-start justify-between gap-5 border-t border-line py-4">
      <div className="min-w-0">
        <h4 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-heading">
          {row.name}
          <OfferMark row={row} />
        </h4>
        {row.description && (
          <p className="mt-1 line-clamp-2 text-sm text-muted-ink">{row.description}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <RowPrice ctx={ctx} row={row} />
        <Book ctx={ctx} row={row} show={show} />
      </div>
    </li>
  );
}

export function ServicesSection({ ctx, section, props, variant }: Props) {
  const rows = rowsOf({ ctx, props });
  if (rows.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>لا توجد خدمات مفعّلة لعرضها في هذا القسم.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }
  const show = props.showBook;

  if (variant === "cards") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
          <Collapsible
            ctx={ctx}
            rows={rows}
            visible={9}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            tailClassName="mt-5"
            render={(row, i) => (
              <Card key={row.key} ctx={ctx} section={section} row={row} show={show} i={i} />
            )}
          />
        </Container>
      </Band>
    );
  }

  if (variant === "tabs") {
    const groups = groupByCategory(rows);
    const list = (items: Row[]) => (
      <ul className="grid gap-x-12 lg:grid-cols-2">
        {items.map((row) => (
          <CompactRow key={row.key} ctx={ctx} row={row} show={show} />
        ))}
      </ul>
    );
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} />
          {groups.length > 1 ? (
            <Switcher
              label={tx(ctx, props.title) || ui("services", ctx.locale)}
              tabs={groups.map((g) => (
                <span key={g.name}>
                  {g.name}
                  <span className="ms-2 tabular-nums opacity-60">{g.rows.length}</span>
                </span>
              ))}
              panels={groups.map((g) => list(g.rows))}
              listClassName="site-scroll-x -mx-5 mb-2 gap-2 px-5 sm:mx-0 sm:flex-wrap sm:px-0"
              tabClassName="shrink-0 whitespace-nowrap rounded-[var(--site-btn-radius)] border px-4 py-2 text-[0.95rem] font-medium transition-colors"
              activeClassName="border-primary bg-primary text-primary-foreground"
              inactiveClassName="border-line text-text hover:border-heading/40"
            />
          ) : (
            list(rows)
          )}
        </Container>
      </Band>
    );
  }

  return (
    <Band section={section}>
      <Container>
        <Head ctx={ctx} section={section} title={props.title} text={props.text} layout="split" />
        <Ledger ctx={ctx} section={section} props={props} rows={rows} />
      </Container>
    </Band>
  );
}
