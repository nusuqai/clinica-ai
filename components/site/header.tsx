import { Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { telHref } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import { ui } from "@/lib/site/text";
import { MobileMenu } from "./mobile-menu";
import { Btn, Container, tx, type SiteCtx } from "./primitives";

// The site header: brand, links to the page's sections, language switch,
// sign-in / account, and the main call to action. Three layouts.

export interface NavLink {
  href: string;
  label: string;
}

export function navLinks(ctx: SiteCtx, sections: SiteSection[]): NavLink[] {
  return sections
    .map((s) => ({ href: `#${s.id}`, label: tx(ctx, s.navLabel) }))
    .filter((l) => l.label);
}

export function Brand({ ctx, className }: { ctx: SiteCtx; className?: string }) {
  const { name, logoUrl } = ctx.data.clinic;
  return (
    <a href={ctx.hrefs.home} className={cn("flex min-w-0 items-center gap-3", className)}>
      {logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- logos may be SVG / ICO
        <img
          src={logoUrl}
          alt=""
          width={40}
          height={40}
          className="h-10 w-10 shrink-0 object-contain"
        />
      )}
      <span className="site-display truncate text-[1.15rem] font-semibold leading-tight text-heading">
        {name}
      </span>
    </a>
  );
}

/** Sign in, the patient's account, or the team's dashboard — whichever applies. */
function accountLink(ctx: SiteCtx): NavLink {
  if (ctx.viewer.staffHref)
    return { href: ctx.viewer.staffHref, label: ui("dashboard", ctx.locale) };
  if (ctx.viewer.isAuthenticated && ctx.viewer.isPatient)
    return { href: ctx.hrefs.account, label: ui("account", ctx.locale) };
  return { href: ctx.hrefs.login, label: ui("login", ctx.locale) };
}

const LINK = "whitespace-nowrap text-[0.95rem] text-text/80 transition-colors hover:text-heading";

function DesktopNav({ links, className }: { links: NavLink[]; className?: string }) {
  if (links.length === 0) return null;
  return (
    <nav className={cn("hidden items-center gap-x-7 lg:flex", className)}>
      {links.map((l) => (
        <a key={l.href} href={l.href} className={LINK}>
          {l.label}
        </a>
      ))}
    </nav>
  );
}

function Utilities({ ctx, className }: { ctx: SiteCtx; className?: string }) {
  const account = accountLink(ctx);
  return (
    <div className={cn("items-center gap-x-5", className)}>
      {ctx.hrefs.otherLocale && (
        <a
          href={ctx.hrefs.otherLocale}
          hrefLang={ctx.locale === "ar" ? "en" : "ar"}
          lang={ctx.locale === "ar" ? "en" : "ar"}
          className="whitespace-nowrap text-[0.9rem] text-text/70 hover:text-heading"
        >
          {ui("language", ctx.locale)}
        </a>
      )}
      <a
        href={account.href}
        className="whitespace-nowrap text-[0.9rem] text-text/70 hover:text-heading"
      >
        {account.label}
      </a>
    </div>
  );
}

function Cta({ ctx, className }: { ctx: SiteCtx; className?: string }) {
  const button = ctx.doc.header.cta ?? {
    label: {},
    action: "book" as const,
    style: "primary" as const,
  };
  return <Btn ctx={ctx} button={button} size="sm" className={className} />;
}

function Sheet({ ctx, links }: { ctx: SiteCtx; links: NavLink[] }) {
  const account = accountLink(ctx);
  return (
    <Container className="flex flex-col py-4">
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          className="site-display border-b border-line py-3.5 text-lg font-medium text-heading"
        >
          {l.label}
        </a>
      ))}
      <div className="flex items-center justify-between gap-4 pt-4 text-[0.95rem]">
        <a href={account.href} className="py-2 text-text/80">
          {account.label}
        </a>
        {ctx.hrefs.otherLocale && (
          <a href={ctx.hrefs.otherLocale} className="py-2 text-text/80">
            {ui("language", ctx.locale)}
          </a>
        )}
      </div>
    </Container>
  );
}

function Menu({ ctx, links }: { ctx: SiteCtx; links: NavLink[] }) {
  return (
    <MobileMenu openLabel={ui("menu", ctx.locale)} closeLabel={ui("close", ctx.locale)}>
      <Sheet ctx={ctx} links={links} />
    </MobileMenu>
  );
}

export function SiteHeader({ ctx, sections }: { ctx: SiteCtx; sections: SiteSection[] }) {
  const links = navLinks(ctx, sections);
  const variant = ctx.doc.header.variant;

  if (variant === "floating") {
    return (
      <header className="sticky top-0 z-40 pt-3">
        <Container>
          <div className="relative flex items-center justify-between gap-4 rounded-[var(--site-btn-radius)] border border-line bg-surface/90 py-2 pe-2 ps-5 shadow-[0_10px_30px_-18px_rgb(var(--ink)/0.45)] backdrop-blur-md">
            <Brand ctx={ctx} />
            <DesktopNav links={links} />
            <div className="flex items-center gap-2 lg:gap-5">
              <Utilities ctx={ctx} className="hidden lg:flex" />
              <Cta ctx={ctx} />
              <Menu ctx={ctx} links={links} />
            </div>
          </div>
        </Container>
      </header>
    );
  }

  if (variant === "stacked") {
    const phone = ctx.data.callNumber;
    return (
      <>
        {/* Letterhead: the name centred, contact and utilities at the edges. */}
        <div className="border-b border-line bg-background">
          <Container className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-5 lg:py-7">
            <div className="hidden lg:block">
              {phone && (
                <a
                  href={telHref(phone)}
                  dir="ltr"
                  className="inline-flex items-center gap-2 text-[0.9rem] tabular-nums text-text/70 hover:text-heading"
                >
                  <Phone aria-hidden="true" className="h-3.5 w-3.5" />
                  {phone}
                </a>
              )}
            </div>
            <Brand
              ctx={ctx}
              className="col-start-1 justify-self-start lg:col-start-2 lg:justify-self-center"
            />
            <Utilities ctx={ctx} className="hidden justify-self-end lg:flex" />
          </Container>
        </div>
        <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur-md">
          <Container className="relative flex min-h-14 items-center justify-between gap-4">
            <DesktopNav links={links} />
            <span className="lg:hidden">
              <Menu ctx={ctx} links={links} />
            </span>
            <Cta ctx={ctx} />
          </Container>
        </header>
      </>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur-md">
      <Container className="relative flex min-h-[4.25rem] items-center justify-between gap-4">
        <Brand ctx={ctx} />
        <DesktopNav links={links} />
        <div className="flex items-center gap-2 lg:gap-5">
          <Utilities ctx={ctx} className="hidden lg:flex" />
          <Cta ctx={ctx} />
          <Menu ctx={ctx} links={links} />
        </div>
      </Container>
    </header>
  );
}
