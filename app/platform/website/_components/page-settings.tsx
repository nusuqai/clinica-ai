"use client";

import { Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { SeoFields } from "./seo-fields";
import {
  cleanPath,
  isInMenu,
  movePage,
  pathProblem,
  renamePage,
  setInMenu,
  updatePage,
} from "@/lib/website/sites";
import type { Site, SitePage } from "@/lib/website/types";

/** A page's name, address and place in the menu. */
export function PageSettings({
  site,
  page,
  onChange,
  onDuplicate,
  onDelete,
}: {
  site: Site;
  page: SitePage;
  onChange: (change: (site: Site) => Site) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  // What is being typed; it reaches the site only once it is a valid address.
  const [path, setPath] = useState(page.path);
  const problem = page.required ? null : pathProblem(site, page.id, path);

  return (
    <div className="space-y-5 p-4">
      <div>
        <h2 className="font-heading text-base font-bold text-foreground">{page.title.ar}</h2>
        <p className="mt-1 font-sans text-[13px] leading-relaxed text-muted-foreground">
          {page.record
            ? `تصميم واحد لكل ${page.record === "service" ? "الخدمات" : "الأطباء"}. المعاينة تعرض أول ${page.record === "service" ? "خدمة" : "طبيب"}، وعنوان كل صفحة يُكتب من «المحتوى».`
            : page.required
              ? "صفحة أساسية في كل موقع لأن النظام يعتمد عليها. صمّمها كما تريد؛ عنوانها ثابت ولا تُحذف."
              : "صفحة خاصة بهذا الموقع."}
        </p>
      </div>
      {(["ar", "en"] as const).map((locale) => (
        <div key={locale} className="space-y-1.5">
          <label
            htmlFor={`page-title-${locale}`}
            className="font-sans text-sm font-medium text-foreground"
          >
            {locale === "ar" ? "اسم الصفحة بالعربية" : "اسم الصفحة بالإنجليزية"}
          </label>
          <Input
            id={`page-title-${locale}`}
            dir={locale === "ar" ? "rtl" : "ltr"}
            value={page.title[locale]}
            onChange={(e) => {
              const title = { ...page.title, [locale]: e.target.value };
              onChange((s) => renamePage(s, page.id, title));
            }}
          />
        </div>
      ))}
      <div className="space-y-1.5">
        <label htmlFor="page-path" className="font-sans text-sm font-medium text-foreground">
          العنوان
        </label>
        <Input
          id="page-path"
          dir="ltr"
          disabled={page.required}
          value={path}
          aria-invalid={!!problem}
          aria-describedby={problem ? "page-path-problem" : undefined}
          onChange={(e) => {
            const next = cleanPath(e.target.value);
            setPath(next);
            if (!pathProblem(site, page.id, next)) onChange((s) => movePage(s, page.id, next));
          }}
        />
        {problem && (
          <p id="page-path-problem" role="alert" className="font-sans text-xs text-destructive">
            {problem}
          </p>
        )}
      </div>
      {!page.record && (
        <div className="flex min-h-9 items-center justify-between gap-3">
          <label htmlFor="page-menu" className="font-sans text-sm font-medium text-foreground">
            تظهر في قائمة الموقع
          </label>
          <Switch
            id="page-menu"
            checked={isInMenu(site, page)}
            onCheckedChange={(on) => onChange((s) => setInMenu(s, page, on))}
          />
        </div>
      )}
      <SeoFields
        page={page}
        onChange={(seo) => onChange((s) => updatePage(s, page.id, (p) => ({ ...p, seo })))}
      />
      {page.path === "/book" && (
        <div className="space-y-1.5">
          <p id="booking-mode" className="font-sans text-sm font-medium text-foreground">
            أزرار الحجز في الموقع
          </p>
          <Select
            dir="rtl"
            value={site.booking}
            onValueChange={(booking) =>
              onChange((s) => ({ ...s, booking: booking as Site["booking"] }))
            }
          >
            <SelectTrigger aria-labelledby="booking-mode">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="page">تفتح صفحة الحجز</SelectItem>
              <SelectItem value="popup">تفتح الحجز في نافذة فوق الصفحة</SelectItem>
            </SelectContent>
          </Select>
          <p className="font-sans text-xs leading-relaxed text-muted-foreground">
            صفحة الحجز تبقى موجودة في الحالتين، لمن يصل إليها من رابط مباشر.
          </p>
        </div>
      )}
      <div className="flex min-h-9 items-center justify-between gap-3">
        <label htmlFor="page-frame" className="font-sans text-sm font-medium text-foreground">
          الهيدر والفوتر والأزرار العائمة
        </label>
        <Switch
          id="page-frame"
          checked={!page.bare}
          onCheckedChange={(on) =>
            onChange((s) => updatePage(s, page.id, (p) => ({ ...p, bare: !on })))
          }
        />
      </div>
      {!page.record && (
        <div className="flex gap-2 border-t border-border pt-4">
          <Button variant="outline" className="flex-1" onClick={onDuplicate}>
            <Copy />
            نسخ الصفحة
          </Button>
          {!page.required && (
            <Button variant="ghost-destructive" className="flex-1" onClick={onDelete}>
              <Trash2 />
              حذف
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
