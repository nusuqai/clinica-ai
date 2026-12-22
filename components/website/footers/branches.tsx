"use client";

import { MapPin } from "lucide-react";
import { withWhen } from "@/lib/website/fields";
import { t, type L10n } from "@/lib/website/types";
import { cn } from "@/lib/utils";
import { defineDesign, type SectionProps } from "../define";
import {
  Container,
  Phone,
  SiteLogo,
  SocialLinks,
  WORDS,
  rise,
  useBackground,
  useInView,
} from "../parts";
import { useSite, A } from "../site-root";
import {
  Copyright,
  FOOTER_DEFAULTS,
  LOGO_NAME_FIELD,
  FooterLinks,
  Hours,
  footerFields,
  type FooterConfig,
} from "./shared";

interface Config extends FooterConfig {
  showName: boolean;
  heading: L10n;
  headingLook: "plain" | "gradient";
  showHours: boolean;
  branchLook: "lines" | "cards";
}

function BranchesFooter({ config: c, data }: SectionProps<Config>) {
  const { locale } = useSite();
  const band = useBackground(c.background);
  const view = useInView<HTMLElement>();
  const cards = c.branchLook === "cards";

  return (
    <footer {...band} {...view}>
      <Container maxWidth={c.maxWidth}>
        <div style={{ paddingBlock: c.paddingY }}>
          {data.branches.length > 0 && (
            <>
              <h2
                className={cn(
                  "site-heading w-fit text-[length:var(--step-4)] text-heading",
                  c.headingLook === "gradient" && "site-heading-gradient"
                )}
              >
                {t(c.heading, locale)}
              </h2>
              <ul
                className={cn(
                  "mt-10 grid md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]",
                  cards ? "gap-4" : "gap-x-10 gap-y-8"
                )}
              >
                {data.branches.map((b, i) => (
                  <li
                    key={b.id}
                    style={{ ...rise(i), ...(cards && { borderRadius: c.radius }) }}
                    className={cn(
                      "site-rise flex flex-col",
                      cards ? "bg-surface p-6" : "border-t-2 border-heading pt-5"
                    )}
                  >
                    <h3 className="site-heading text-[length:var(--step-2)] text-heading">
                      {t(b.name, locale)}
                    </h3>
                    <p className="mt-1 text-muted-foreground">{t(b.address, locale)}</p>
                    <Phone
                      number={b.phone}
                      className="mt-3 w-fit text-[length:var(--step-1)] font-bold text-heading"
                    />
                    {c.showHours && (
                      <Hours branch={b} className="mt-4 text-[length:var(--step-sm)]" />
                    )}
                    <A
                      href={b.mapsUrl}
                      className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 pt-4 font-bold text-brand-ink underline-offset-4 hover:underline"
                    >
                      <MapPin className="size-5" />
                      {WORDS.directions[locale]}
                    </A>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="flex flex-col gap-6 border-t border-border py-8 lg:flex-row lg:items-center">
          <SiteLogo data={data} size={40} showName={c.showName} className="lg:flex-1" />
          <FooterLinks links={c.links} className="flex flex-wrap gap-x-6" />
          {c.showSocials && <SocialLinks data={data} className="-ms-2.5 lg:ms-0" />}
        </div>
        <Copyright data={data} legal={c.legal} className="pb-8" />
      </Container>
    </footer>
  );
}

export const branchesFooter = defineDesign<Config>({
  id: "footer-branches",
  name: "الفروع أولًا",
  description:
    "كل فرع بعنوانه ومواعيده ورقمه وزر الخريطة، ثم سطر صغير للشعار والروابط. اختره لعيادة لها أكثر من فرع.",
  uses: ["contact", "branches"],
  Component: BranchesFooter,
  defaults: {
    ...FOOTER_DEFAULTS,
    showName: true,
    background: { type: "tone", tone: "gradient-soft" },
    heading: { ar: "زورنا في أقرب فرع إليك", en: "Visit the branch nearest you" },
    headingLook: "plain",
    showHours: true,
    branchLook: "lines",
  },
  fields: withWhen(
    footerFields<Config>([
      LOGO_NAME_FIELD,
      { type: "text", key: "heading", label: "العنوان", group: "content" },
      { type: "boolean", key: "showHours", label: "مواعيد كل فرع", group: "content" },
      {
        type: "select",
        key: "branchLook",
        label: "شكل الفروع",
        group: "layout",
        options: [
          { value: "lines", label: "أعمدة بخط علوي" },
          { value: "cards", label: "بطاقات" },
        ],
      },
      {
        type: "select",
        key: "headingLook",
        label: "لون العنوان",
        group: "style",
        options: [
          { value: "plain", label: "لون واحد" },
          { value: "gradient", label: "متدرج" },
        ],
      },
    ]),
    // Only the cards have corners.
    { radius: { key: "branchLook", in: ["cards"] } }
  ),
});
