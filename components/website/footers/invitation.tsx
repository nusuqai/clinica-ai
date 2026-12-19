"use client";

import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineComponent, type SectionProps } from "../define";
import {
  BUTTON_LOOKS,
  Container,
  Phone,
  SiteButton,
  SocialLinks,
  WORDS,
  rise,
  useBackground,
  useInView,
  waHref,
  type ButtonLook,
} from "../parts";
import { useSite } from "../site-root";
import { Copyright, FOOTER_DEFAULTS, FooterLinks, footerFields, type FooterConfig } from "./shared";

interface Config extends FooterConfig {
  heading: L10n;
  text: L10n;
  headingLook: "plain" | "gradient";
  headingSize: number;
  ctaLabel: L10n;
  ctaLook: ButtonLook;
  ctaColor: string | null;
  showWhatsapp: boolean;
  showWordmark: boolean;
  align: "start" | "center";
}

function InvitationFooter({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const centred = c.align === "center";
  const name = t(data.name, locale);

  return (
    <footer {...band} {...view} className="overflow-hidden">
      <Container maxWidth={c.maxWidth}>
        <div
          className={cn("flex flex-col", centred && "items-center text-center")}
          style={{ paddingBlock: c.paddingY }}
        >
          <h2
            className={cn(
              "site-rise site-heading max-w-[18ch] text-heading",
              c.headingLook === "gradient" && "site-heading-gradient"
            )}
            // The exact size is for wide screens; phones get a share of their width.
            style={{ fontSize: `min(${c.headingSize}px, 11vw)`, lineHeight: 1.3 }}
          >
            {t(c.heading, locale)}
          </h2>
          {t(c.text, locale) && (
            <p className="site-rise mt-4 max-w-[52ch] text-[length:var(--step-1)]" style={rise(1)}>
              {t(c.text, locale)}
            </p>
          )}
          <div
            className={cn(
              "site-rise mt-8 flex flex-wrap items-center gap-4",
              centred && "justify-center"
            )}
            style={rise(2)}
          >
            <SiteButton
              href="#book"
              look={c.ctaLook}
              color={c.ctaColor}
              radius={c.radius}
              size="lg"
            >
              {t(c.ctaLabel, locale)}
            </SiteButton>
            {c.showWhatsapp && data.whatsapp && (
              <SiteButton href={waHref(data.whatsapp)} look="outline" radius={c.radius} size="lg">
                <WhatsappIcon className="size-5" />
                {WORDS.whatsapp[locale]}
              </SiteButton>
            )}
            {data.phone && (
              <Phone
                number={data.phone}
                className="px-2 text-[length:var(--step-1)] font-bold text-heading"
              />
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border py-6 lg:flex-row lg:items-center lg:justify-between">
          <FooterLinks links={c.links} className="flex flex-wrap gap-x-7" />
          {c.showSocials && <SocialLinks data={data} className="-ms-2.5 lg:ms-0" />}
        </div>
        <Copyright data={data} legal={c.legal} className="pb-6" />
      </Container>

      {c.showWordmark && (
        // Sized from the name's length so any clinic name spans the screen.
        <p
          aria-hidden
          className="site-heading -mb-[0.06em] select-none whitespace-nowrap text-center text-heading opacity-[0.14]"
          style={{ fontSize: `${Math.min(22, 165 / name.length)}vw`, lineHeight: 1.25 }}
        >
          {name}
        </p>
      )}
    </footer>
  );
}

export const invitationFooter = defineComponent<Config>({
  id: "footer-invitation",
  category: "footer",
  name: "دعوة للحجز",
  description:
    "جملة كبيرة تدعو للحجز، ثم اسم العيادة بحجم الشاشة في النهاية. اختره ليكون آخر ما يراه الزائر هو زر الحجز.",
  Component: InvitationFooter,
  defaults: {
    ...FOOTER_DEFAULTS,
    background: { type: "tone", tone: "gradient-deep" },
    paddingY: 104,
    heading: { ar: "موعدك القادم أقرب مما تتوقع", en: "Your next visit is closer than you think" },
    text: {
      ar: "اختر الطبيب والوقت المناسب، ويصلك التأكيد على واتساب.",
      en: "Pick a doctor and a time that suits you. We confirm on WhatsApp.",
    },
    headingLook: "plain",
    headingSize: 72,
    ctaLabel: { ar: "احجز موعدك", en: "Book a visit" },
    ctaLook: "solid",
    ctaColor: null,
    showWhatsapp: true,
    showWordmark: true,
    align: "start",
  },
  fields: footerFields<Config>([
    { type: "text", key: "heading", label: "الجملة الكبيرة", group: "content" },
    { type: "text", key: "text", label: "السطر التوضيحي", group: "content", multiline: true },
    { type: "text", key: "ctaLabel", label: "نص زر الحجز", group: "content" },
    { type: "boolean", key: "showWhatsapp", label: "زر واتساب", group: "content" },
    {
      type: "boolean",
      key: "showWordmark",
      label: "اسم العيادة بحجم الشاشة",
      group: "layout",
    },
    {
      type: "select",
      key: "align",
      label: "المحاذاة",
      group: "layout",
      options: [
        { value: "start", label: "من البداية" },
        { value: "center", label: "في المنتصف" },
      ],
    },
    {
      type: "select",
      key: "headingLook",
      label: "لون الجملة الكبيرة",
      group: "style",
      options: [
        { value: "plain", label: "لون واحد" },
        { value: "gradient", label: "متدرج" },
      ],
    },
    {
      type: "select",
      key: "ctaLook",
      label: "شكل زر الحجز",
      group: "style",
      options: BUTTON_LOOKS,
    },
    {
      type: "color",
      key: "ctaColor",
      label: "لون زر الحجز",
      group: "style",
      advanced: true,
      when: { key: "ctaLook", in: ["solid"] },
    },
    {
      type: "number",
      key: "headingSize",
      label: "حجم الجملة الكبيرة",
      description: "تصغر تلقائيًا على الهاتف.",
      group: "style",
      min: 32,
      max: 128,
      unit: "px",
      advanced: true,
    },
  ]),
});
