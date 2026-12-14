import { telHref, whatsappHref } from "@/lib/site/data";
import type { SiteSection } from "@/lib/site/schema";
import { ui } from "@/lib/site/text";
import { Brand, navLinks, type NavLink } from "./header";
import { Container, tx, type SiteCtx } from "./primitives";

// The site footer. No platform credit of any kind appears on a clinic's site.

const SOCIAL_NAME: Record<string, string> = {
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  X: "X",
  TIKTOK: "TikTok",
  YOUTUBE: "YouTube",
  WEBSITE: "Website",
  OTHER: "Link",
};

const LINK = "text-text/75 transition-colors hover:text-heading";

function Copyright({ ctx }: { ctx: SiteCtx }) {
  const note = tx(ctx, ctx.doc.footer.note);
  return (
    <p className="text-sm text-muted-ink">
      © {new Date().getFullYear()} {ctx.data.clinic.name}. {note || ui("rights", ctx.locale)}
    </p>
  );
}

function Socials({ ctx, className }: { ctx: SiteCtx; className?: string }) {
  if (ctx.data.socials.length === 0) return null;
  return (
    <ul className={className}>
      {ctx.data.socials.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className={LINK}>
            {SOCIAL_NAME[s.platform] ?? s.platform}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Contact({ ctx, className }: { ctx: SiteCtx; className?: string }) {
  const { whatsapp, callNumber, branches } = ctx.data;
  const main = branches.find((b) => b.isMain) ?? branches[0];
  if (!whatsapp && !callNumber && !main?.address) return null;
  return (
    <ul className={className}>
      {callNumber && (
        <li>
          <a href={telHref(callNumber)} dir="ltr" className={`${LINK} tabular-nums`}>
            {callNumber}
          </a>
        </li>
      )}
      {whatsapp && (
        <li>
          <a
            href={whatsappHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            {ui("whatsapp", ctx.locale)}
          </a>
        </li>
      )}
      {main?.address && <li className="text-text/75">{main.address}</li>}
    </ul>
  );
}

function Links({ links, className }: { links: NavLink[]; className?: string }) {
  if (links.length === 0) return null;
  return (
    <ul className={className}>
      {links.map((l) => (
        <li key={l.href}>
          <a href={l.href} className={LINK}>
            {l.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SiteFooter({ ctx, sections }: { ctx: SiteCtx; sections: SiteSection[] }) {
  const links = navLinks(ctx, sections);
  const variant = ctx.doc.footer.variant;
  const { clinic } = ctx.data;
  const about = clinic.tagline || clinic.description;

  if (variant === "minimal") {
    return (
      <footer className="site-section border-t border-line !py-10">
        <Container className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <Brand ctx={ctx} />
          <Links links={links} className="flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem]" />
          <Copyright ctx={ctx} />
        </Container>
      </footer>
    );
  }

  if (variant === "wordmark") {
    return (
      <footer data-tone="inverse" className="site-section overflow-hidden !pb-0 !pt-14 lg:!pt-20">
        <Container>
          <div className="grid gap-10 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
            {about && <p className="max-w-md text-text/80">{about}</p>}
            <Links links={links} className="flex flex-col gap-2.5" />
            <Contact ctx={ctx} className="flex flex-col gap-2.5" />
            <Socials ctx={ctx} className="flex flex-col gap-2.5" />
          </div>
          <div className="mt-12 border-t border-line pt-6">
            <Copyright ctx={ctx} />
          </div>
        </Container>
        {/* The name, set as large as the page allows and cut by the bottom edge. */}
        <p
          aria-hidden="true"
          className="site-display -mb-[0.22em] mt-6 select-none whitespace-nowrap px-5 text-center text-[clamp(3.5rem,17vw,15rem)] font-semibold leading-none text-heading/15"
        >
          {clinic.name}
        </p>
      </footer>
    );
  }

  return (
    <footer data-tone="inverse" className="site-section !pb-8 !pt-14 lg:!pt-20">
      <Container>
        <div className="grid gap-10 text-[0.95rem] sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.2fr_1fr]">
          <div>
            <Brand ctx={ctx} />
            {about && <p className="mt-5 max-w-sm text-text/75">{about}</p>}
          </div>
          <Links links={links} className="flex flex-col gap-2.5" />
          <div>
            <p className="site-display mb-3 font-semibold text-heading">
              {ui("contact", ctx.locale)}
            </p>
            <Contact ctx={ctx} className="flex flex-col gap-2.5" />
          </div>
          {ctx.data.socials.length > 0 && (
            <div>
              <p className="site-display mb-3 font-semibold text-heading">
                {ui("followUs", ctx.locale)}
              </p>
              <Socials ctx={ctx} className="flex flex-col gap-2.5" />
            </div>
          )}
        </div>
        <div className="mt-12 border-t border-line pt-6">
          <Copyright ctx={ctx} />
        </div>
      </Container>
    </footer>
  );
}
