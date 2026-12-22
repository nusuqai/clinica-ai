"use client";

import { Palette } from "lucide-react";
import type { ReactNode } from "react";
import type { Site, SiteBrand } from "@/lib/website/types";
import { MediaControl } from "./media-control";
import { useStudio } from "./studio-provider";

/**
 * The website's own pictures of the clinic (theme.brand): the logo in its
 * header and footer, the browser tab icon and the picture shown when a link
 * is shared. Nothing else in the platform has a logo: the dashboard and the
 * clinic's other pages show the published one. Colours come from the palette.
 */
export function BrandSettings({ site }: { site: Site }) {
  const { theme, setBrand } = useStudio();
  const brand = theme.brand;
  const set = (key: keyof SiteBrand) => (value: string | null) =>
    setBrand({ ...brand, [key]: value });
  const name = site.data.name.ar || site.name;
  const icon = brand.icon ?? brand.logo;
  const share = brand.shareImage;

  return (
    <div className="space-y-6 p-4">
      <div>
        <h2 className="font-heading text-base font-bold text-foreground">هوية الموقع</h2>
        <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
          صور العيادة في موقعها. بعد النشر يظهر الشعار أيضًا في لوحة التحكم وصفحات الدخول.
        </p>
      </div>

      <Slot
        label="الشعار"
        hint="في الهيدر والفوتر. يُفضّل خلفية شفافة (PNG أو WEBP)."
        control={
          <MediaControl kind="image" label="الشعار" value={brand.logo} onChange={set("logo")} />
        }
      />
      <Slot
        label="الشعار على الخلفيات الداكنة"
        hint="للوضع الداكن. اتركه فارغًا ليظهر الشعار نفسه."
        control={
          <MediaControl
            kind="image"
            label="الشعار على الخلفيات الداكنة"
            value={brand.logoDark}
            onChange={set("logoDark")}
          />
        }
      />

      <Slot
        label="أيقونة المتصفح"
        hint="مربعة، ٥١٢×٥١٢ أو أكبر. فارغة تعني الشعار."
        control={
          <MediaControl
            kind="image"
            label="أيقونة المتصفح"
            value={brand.icon}
            onChange={set("icon")}
          />
        }
      >
        {/* Where it shows: a browser tab with the site's name. */}
        <div
          aria-hidden
          className="flex h-9 max-w-full items-center gap-2 rounded-t-lg border border-b-0 border-border bg-muted/50 px-3"
        >
          {icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={icon} alt="" className="size-4 shrink-0 object-contain" />
          ) : (
            <span className="size-4 shrink-0 rounded-sm bg-muted-foreground/30" />
          )}
          <span className="truncate font-sans text-xs text-foreground">{name}</span>
        </div>
      </Slot>

      <Slot
        label="صورة المشاركة"
        hint="تظهر عند مشاركة رابط الموقع على واتساب وفيسبوك، ١٢٠٠×٦٣٠. فارغة تعني أول صورة في الصفحة."
        control={
          <MediaControl
            kind="image"
            label="صورة المشاركة"
            value={brand.shareImage}
            onChange={set("shareImage")}
          />
        }
      >
        {/* Where it shows: a link preview in a chat. */}
        <div aria-hidden className="overflow-hidden rounded-lg border border-border bg-muted/40">
          <div className="aspect-[1.91/1] bg-muted">
            {share && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={share} alt="" className="size-full object-cover" />
            )}
          </div>
          <p className="truncate px-3 py-2 font-sans text-xs font-medium text-foreground">{name}</p>
        </div>
      </Slot>

      <p className="flex gap-2.5 rounded-lg border border-border bg-muted/40 p-3 font-sans text-[13px] leading-relaxed text-muted-foreground">
        <Palette aria-hidden className="mt-0.5 size-4 shrink-0" />
        <span>
          الألوان تأتي من لوحة الألوان في الشريط أعلى المعاينة، وتلوّن أيضًا صفحات الدخول وحساب
          المريض بعد النشر.
        </span>
      </p>
    </div>
  );
}

function Slot({
  label,
  hint,
  control,
  children,
}: {
  label: string;
  hint: string;
  control: ReactNode;
  /** A preview of where the picture shows. */
  children?: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div>
        <p className="font-sans text-sm font-medium text-foreground">{label}</p>
        <p className="mt-0.5 font-sans text-xs leading-relaxed text-muted-foreground">{hint}</p>
      </div>
      {control}
      {children}
    </div>
  );
}
