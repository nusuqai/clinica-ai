import { cn } from "@/lib/utils";
import type { SiteSection } from "@/lib/site/schema";
import type { SectionProps } from "@/lib/site/sections";
import { ui } from "@/lib/site/text";
import { Band, Container, EmptyNote, Head, Photo, rv, tx, type SiteCtx } from "../primitives";

// "About" (the clinic or the doctor, in their own words) and "Credentials"
// (a solo doctor's qualifications and areas of expertise).

interface AboutProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"about">;
  variant: string;
}

function aboutContent({ ctx, props }: Pick<AboutProps, "ctx" | "props">) {
  const own = tx(ctx, props.text);
  const bio = props.useDoctorBio ? (ctx.data.soloDoctor?.bio ?? "") : "";
  const points = props.points
    .map((p) => ({ title: tx(ctx, p.title), text: tx(ctx, p.text) }))
    .filter((p) => p.title || p.text);
  return {
    title: tx(ctx, props.title),
    // Paragraphs: the written text, else the doctor's bio, else the clinic's description.
    paragraphs: (own || bio || ctx.data.clinic.description)
      .split(/\n{2,}|\r?\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    points,
  };
}

function Points({
  section,
  points,
  className,
}: {
  section: SiteSection;
  points: { title: string; text: string }[];
  className?: string;
}) {
  if (points.length === 0) return null;
  return (
    <ul className={className}>
      {points.map((p, i) => (
        <li key={i} {...rv(section, "rise", i)} className="border-t border-line pt-5">
          {p.title && <h3 className="site-h3">{p.title}</h3>}
          {p.text && <p className="mt-2 text-muted-ink">{p.text}</p>}
        </li>
      ))}
    </ul>
  );
}

export function AboutSection({ ctx, section, props, variant }: AboutProps) {
  const { title, paragraphs, points } = aboutContent({ ctx, props });
  if (paragraphs.length === 0 && points.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>اكتب نص «عن العيادة» من المحرر ليظهر هذا القسم.</EmptyNote>
        </Container>
      </Band>
    ) : null;
  }

  if (variant === "split") {
    const [lead, ...rest] = paragraphs;
    return (
      <Band section={section}>
        <Container>
          <div
            className={cn(
              "grid gap-10 lg:gap-16",
              props.image
                ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center"
                : "lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]"
            )}
          >
            {props.image ? (
              <div
                {...rv(section, "unveil")}
                className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius)]"
              >
                <Photo
                  src={props.image.url}
                  alt={tx(ctx, props.image.alt)}
                  sizes="(min-width:1024px) 40vw, 100vw"
                />
              </div>
            ) : (
              title && (
                <h2 {...rv(section, "fade")} className="site-h2 lg:sticky lg:top-28 lg:self-start">
                  {title}
                </h2>
              )
            )}
            <div>
              {props.image && title && (
                <h2 {...rv(section, "fade")} className="site-h2 mb-6">
                  {title}
                </h2>
              )}
              {lead && (
                <p {...rv(section, "fade", 1)} className="site-lead text-text">
                  {lead}
                </p>
              )}
              {rest.map((p, i) => (
                <p key={i} {...rv(section, "fade", 1)} className="mt-5 text-muted-ink">
                  {p}
                </p>
              ))}
              <Points
                section={section}
                points={points}
                className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2"
              />
            </div>
          </div>
        </Container>
      </Band>
    );
  }

  // statement: the text itself, set large, is the section.
  const [lead, ...rest] = paragraphs;
  return (
    <Band section={section}>
      <Container>
        {title && (
          <h2 {...rv(section, "fade")} className="site-h3 mb-6 text-brand">
            {title}
          </h2>
        )}
        {lead && (
          <p
            {...rv(section, "fade", 1)}
            className="site-display max-w-[58rem] text-[clamp(1.45rem,1.1rem+1.6vw,2.35rem)] font-medium leading-[1.7] text-heading ltr:leading-[1.35]"
          >
            {lead}
          </p>
        )}
        {rest.length > 0 && (
          <div className="mt-8 grid max-w-[58rem] gap-5 text-muted-ink sm:grid-cols-2 sm:gap-10">
            {rest.map((p, i) => (
              <p key={i} {...rv(section, "fade", 2)}>
                {p}
              </p>
            ))}
          </div>
        )}
        <Points
          section={section}
          points={points}
          className="mt-14 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
        />
      </Container>
    </Band>
  );
}

// ─── Credentials ─────────────────────────────────────────────────────────────

interface CredentialsProps {
  ctx: SiteCtx;
  section: SiteSection;
  props: SectionProps<"credentials">;
  variant: string;
}

interface Group {
  label: string;
  items: { title: string; note: string }[];
}

function credentialGroups({ ctx, props }: Pick<CredentialsProps, "ctx" | "props">): Group[] {
  if (props.content === "custom") {
    const items = props.items
      .map((i) => ({ title: tx(ctx, i.title), note: tx(ctx, i.note) }))
      .filter((i) => i.title);
    return items.length ? [{ label: "", items }] : [];
  }
  const doctor = ctx.data.soloDoctor;
  if (!doctor) return [];
  const plain = (list: string[]) => list.map((title) => ({ title, note: "" }));
  return [
    { label: ui("qualifications", ctx.locale), items: plain(doctor.qualifications) },
    { label: ui("expertise", ctx.locale), items: plain(doctor.expertise) },
  ].filter((g) => g.items.length > 0);
}

export function CredentialsSection({ ctx, section, props, variant }: CredentialsProps) {
  const groups = credentialGroups({ ctx, props });
  if (groups.length === 0) {
    return ctx.preview ? (
      <Band section={section}>
        <Container>
          <EmptyNote ctx={ctx}>
            أضف مؤهلات الطبيب ومجالات خبرته في بياناته، أو اكتب البنود يدوياً من المحرر.
          </EmptyNote>
        </Container>
      </Band>
    ) : null;
  }

  if (variant === "columns") {
    return (
      <Band section={section}>
        <Container>
          <Head ctx={ctx} section={section} title={props.title} text={props.text} />
          <div className={cn("grid gap-6", groups.length > 1 && "lg:grid-cols-2")}>
            {groups.map((group, g) => (
              <div
                key={g}
                {...rv(section, "rise", g)}
                className="rounded-[var(--radius)] bg-surface p-7 lg:p-9"
              >
                {group.label && <h3 className="site-h3 mb-5">{group.label}</h3>}
                <ul>
                  {group.items.map((item, i) => (
                    <li key={i} className="border-t border-line py-3.5 first:border-t-0 first:pt-0">
                      <p className="font-medium text-heading">{item.title}</p>
                      {item.note && <p className="mt-0.5 text-sm text-muted-ink">{item.note}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </Band>
    );
  }

  // timeline: one line down the start edge, a mark per entry.
  return (
    <Band section={section}>
      <Container>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
          <Head
            ctx={ctx}
            section={section}
            title={props.title}
            text={props.text}
            className="!mb-0 lg:sticky lg:top-28 lg:self-start"
          />
          <div className="flex flex-col gap-12">
            {groups.map((group, g) => (
              <div key={g}>
                {group.label && (
                  <h3 {...rv(section, "fade")} className="mb-5 text-sm font-medium text-brand">
                    {group.label}
                  </h3>
                )}
                <ol className="border-s border-line">
                  {group.items.map((item, i) => (
                    <li
                      key={i}
                      {...rv(section, "rise", i)}
                      className="relative pb-7 ps-7 last:pb-0"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -start-[5px] top-[0.7em] h-[9px] w-[9px] rounded-full border-2 border-accent bg-background"
                      />
                      <p className="site-display text-[1.2rem] font-medium leading-snug text-heading">
                        {item.title}
                      </p>
                      {item.note && <p className="mt-1 text-muted-ink">{item.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </Band>
  );
}
