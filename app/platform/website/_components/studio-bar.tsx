"use client";

import {
  Blocks,
  Globe,
  LayoutTemplate,
  ListChecks,
  Palette as PaletteIcon,
  Type,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { getFontPair } from "@/lib/website/typography";
import { useStudio } from "./studio-provider";

const PAGES = [
  { href: "/platform/website/clinics", label: "مواقع العيادات", icon: Globe },
  { href: "/platform/website", label: "المكونات", icon: Blocks },
  { href: "/platform/website/pages", label: "نماذج مواقع", icon: LayoutTemplate },
  { href: "/platform/website/colors", label: "الألوان", icon: PaletteIcon },
  { href: "/platform/website/fonts", label: "الخطوط", icon: Type },
  { href: "/platform/website/usage", label: "استخدام المكونات", icon: ListChecks },
];

/** Title, the pages, and the theme every page is currently wearing. */
export function StudioBar() {
  const pathname = usePathname();
  const { theme } = useStudio();
  const { palette } = theme;
  const pair = getFontPair(theme.type.pairId);

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-8 gap-y-2 border-b border-border bg-card px-4 py-2 md:px-5">
      <h1 className="font-heading text-lg font-bold text-foreground">مكتبة المواقع</h1>
      <nav aria-label="أقسام المكتبة" className="flex flex-wrap gap-1">
        {PAGES.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href || (href !== "/platform/website" && pathname.startsWith(`${href}/`));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 items-center gap-2 rounded-lg px-3 font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                active
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="ms-auto hidden items-center gap-3 font-sans text-xs text-muted-foreground lg:flex">
        <span>{palette.name.ar}</span>
        <span className="flex h-6 overflow-hidden rounded-md ring-1 ring-black/10">
          {[palette.primary, palette.secondary, palette.accent, palette.background].map((c, i) => (
            <span key={i} className="w-5" style={{ backgroundColor: c }} />
          ))}
        </span>
        <span
          className="text-base leading-none text-foreground"
          style={{ fontFamily: `"${pair.heading}"`, fontWeight: pair.headingWeight }}
        >
          {pair.name.ar}
        </span>
      </div>
    </header>
  );
}
