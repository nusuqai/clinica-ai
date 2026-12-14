import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SiteData, SiteOffer, SitePrice } from "@/lib/site/data";
import { telHref, whatsappHref } from "@/lib/site/data";
import type {
  Locale,
  LText,
  Reveal,
  SiteButton,
  SiteDocument,
  SiteSection,
} from "@/lib/site/schema";
import { fill, pick, ui, type TextVars } from "@/lib/site/text";

// Shared pieces of every clinic website section. Server components: no state,
// no handlers. Colours are the semantic Tailwind classes only (docs/website-builder.md).

/** Everything a section needs besides its own content. */
export interface SiteCtx {
  doc: SiteDocument;
  data: SiteData;
  locale: Locale;
  dir: "rtl" | "ltr";
  /** Rendering the draft in the editor or through the private link. */
  preview: boolean;
  viewer: {
    isAuthenticated: boolean;
    isPatient: boolean;
    /** Dashboard link for the clinic's team (and platform admins); null otherwise. */
    staffHref: string | null;
  };
  hrefs: {
    home: string;
    login: string;
    register: string;
    account: string;
    /** This page in the site's other language; null on a one-language site. */
    otherLocale: string | null;
  };
  vars: TextVars;
  /** The solo clinic's doctor as the booking flow needs them; null on a center. */
  soloBooking: {
    id: string;
    name: string;
    displayName: string;
    specialty: string;
    services: string[];
    photo: string | null;
  } | null;
}

/** A localized text of the document, in the page's language, placeholders filled. */
export const tx = (ctx: SiteCtx, text: LText | null | undefined): string =>
  fill(pick(text, ctx.locale), ctx.vars);

type RevealKind = Exclude<Reveal, "inherit" | "none">;

/**
 * Props that make an element arrive as it scrolls into view. `kind` is what
 * the section's design asks for; the section's own `reveal` setting overrides
 * it, and `none` switches it off. `i` staggers siblings.
 */
export function rv(
  section: Pick<SiteSection, "reveal">,
  kind: RevealKind,
  i = 0
): { "data-reveal"?: string; style?: CSSProperties } {
  if (section.reveal === "none") return {};
  const resolved = section.reveal === "inherit" ? kind : section.reveal;
  // "cascade" is a staggered rise; a single element simply rises.
  return {
    "data-reveal": resolved === "cascade" ? "rise" : resolved,
    style: i ? ({ "--i": i } as CSSProperties) : undefined,
  };
}

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("site-container", className)}>{children}</div>;
}

/** A section band: sets the id (anchor target) and the tone its children inherit. */
export function Band({
  section,
  className,
  children,
  bleed = false,
}: {
  section: Pick<SiteSection, "id" | "tone">;
  className?: string;
  children: ReactNode;
  /** No vertical padding (the section draws its own edge-to-edge layout). */
  bleed?: boolean;
}) {
  return (
    <section
      id={section.id}
      data-tone={section.tone}
      className={cn("site-section", bleed && "!py-0", className)}
    >
      {children}
    </section>
  );
}

/**
 * Section heading: the title, and the intro text when there is one.
 * - start: stacked at the start edge.
 * - center: stacked and centred.
 * - split: title at the start, text at the end, sharing a baseline on wide screens.
 */
export function Head({
  ctx,
  section,
  title,
  text,
  layout = "start",
  className,
  children,
}: {
  ctx: SiteCtx;
  section: Pick<SiteSection, "reveal">;
  title: LText;
  text?: LText;
  layout?: "start" | "center" | "split";
  className?: string;
  /** Extra controls set beside the heading (filters, links). */
  children?: ReactNode;
}) {
  const t = tx(ctx, title);
  const body = tx(ctx, text);
  if (!t && !body && !children) return null;
  return (
    <div
      {...rv(section, "fade")}
      className={cn(
        "mb-10 lg:mb-14",
        layout === "center" && "mx-auto max-w-2xl text-center",
        layout === "split" &&
          "grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:items-end lg:gap-16",
        layout === "start" && "max-w-3xl",
        className
      )}
    >
      {t && <h2 className="site-h2">{t}</h2>}
      {(body || children) && (
        <div className={cn(layout !== "split" && t && "mt-4")}>
          {body && <p className="site-lead text-muted-ink">{body}</p>}
          {children}
        </div>
      )}
    </div>
  );
}

const BTN_STYLE: Record<SiteButton["style"], string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "border border-line bg-transparent text-heading hover:border-heading/40 hover:bg-tint",
  quiet:
    "!min-h-0 !rounded-none !px-0 !py-1 text-brand underline decoration-brand/30 underline-offset-[6px] hover:decoration-brand",
};

/** Where a button leads; null when it has nowhere to go (e.g. no WhatsApp number). */
export function buttonHref(ctx: SiteCtx, button: Pick<SiteButton, "action" | "target">) {
  switch (button.action) {
    case "book":
      return "#book";
    case "whatsapp":
      return ctx.data.whatsapp ? whatsappHref(ctx.data.whatsapp) : null;
    case "call":
      return ctx.data.callNumber ? telHref(ctx.data.callNumber) : null;
    case "section":
      return button.target ? `#${button.target.replace(/^#/, "")}` : null;
    case "link":
      return button.target || null;
  }
}

const DEFAULT_LABEL = {
  book: "book",
  whatsapp: "whatsapp",
  call: "call",
  section: "more",
  link: "more",
} as const;

export function Btn({
  ctx,
  button,
  size,
  className,
}: {
  ctx: SiteCtx;
  button: SiteButton;
  size?: "sm";
  className?: string;
}) {
  const href = buttonHref(ctx, button);
  if (!href) return null;
  const label = tx(ctx, button.label) || ui(DEFAULT_LABEL[button.action], ctx.locale);
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      data-size={size}
      className={cn("site-btn", BTN_STYLE[button.style], className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label}
    </a>
  );
}

export function Buttons({
  ctx,
  buttons,
  className,
}: {
  ctx: SiteCtx;
  buttons: SiteButton[];
  className?: string;
}) {
  const visible = buttons.filter((b) => buttonHref(ctx, b));
  if (visible.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-3", className)}>
      {visible.map((b, i) => (
        <Btn key={i} ctx={ctx} button={b} />
      ))}
    </div>
  );
}

/** An arrow pointing "onward" in the page's reading direction. */
export function Onward({ dir, className }: { dir: "rtl" | "ltr"; className?: string }) {
  const Icon = dir === "rtl" ? ArrowLeft : ArrowRight;
  return <Icon aria-hidden="true" className={cn("h-4 w-4 shrink-0", className)} />;
}

const STORAGE_PUBLIC = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`
  : null;

/**
 * Only images in our own public storage go through the image optimizer (the
 * one host next.config.ts allows); a local stack is served as it is.
 */
const optimizable = (src: string) =>
  !!STORAGE_PUBLIC &&
  src.startsWith(STORAGE_PUBLIC) &&
  !/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(src);

/** A photo filling its (sized, relatively positioned) parent. */
export function Photo({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!optimizable(src)}
      className={cn("object-cover", className)}
    />
  );
}

/** The first letter of a name, for people and things that have no picture. */
export function Monogram({ name, className }: { name: string; className?: string }) {
  const letter =
    name
      .replace(/^(د\.|Dr\.?)\s*/i, "")
      .trim()
      .charAt(0) || "·";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "site-display flex h-full w-full select-none items-center justify-center bg-tint text-brand",
        className
      )}
    >
      {letter}
    </span>
  );
}

/**
 * A price: the amount large, the unit small. With an offer, the offer price
 * leads and the regular price is struck through beside it.
 */
export function Price({
  price,
  offer,
  className,
  size = "md",
}: {
  price: SitePrice;
  offer?: SiteOffer | null;
  className?: string;
  size?: "md" | "lg";
}) {
  const shown = offer?.price ?? price;
  const amountClass = size === "lg" ? "text-3xl" : "text-lg";
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 tabular-nums", className)}>
      {shown.amount ? (
        <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
          {shown.prefix && <span className="text-sm text-muted-ink">{shown.prefix}</span>}
          <span className={cn("site-display font-semibold text-heading", amountClass)}>
            {shown.amount}
          </span>
          <span className="text-sm text-muted-ink">{shown.unit}</span>
        </span>
      ) : (
        <span className="text-sm text-muted-ink">{shown.text}</span>
      )}
      {offer && price.amount && (
        <s className="text-sm text-muted-ink decoration-brand/60">{price.amount}</s>
      )}
    </span>
  );
}

/** Placeholder a section shows in the editor preview when it has nothing to list. */
export function EmptyNote({ ctx, children }: { ctx: SiteCtx; children: ReactNode }) {
  if (!ctx.preview) return null;
  return (
    <p
      dir="rtl"
      className="rounded-[var(--radius)] border border-dashed border-line px-5 py-8 text-center text-sm text-muted-ink"
    >
      {children}
    </p>
  );
}

export type { SiteData };
