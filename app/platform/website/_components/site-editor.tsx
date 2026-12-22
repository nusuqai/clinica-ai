"use client";

import { BadgeCheck, Copy, Eye, EyeOff, Lock, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { getSiteComponent } from "@/components/website/registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ANCHOR_PAGE } from "@/lib/website/links";
import type { PreviewTarget } from "@/lib/website/preview";
import { recordPage } from "@/lib/website/record";
import { freePath, newPageId, removePage, updatePage } from "@/lib/website/sites";
import { same } from "@/lib/website/same";
import type { Site, SitePage, SiteSection } from "@/lib/website/types";
import { AddSectionDialog } from "./add-section-dialog";
import { BrandSettings } from "./brand-settings";
import { ConfigPanel } from "./config-panel";
import { DarkModeControl } from "./dark-mode-control";
import { EditorScopeProvider } from "./editor-scope";
import { announceLink } from "./link-notice";
import { PageSettings } from "./page-settings";
import { PreviewFrame } from "./preview-frame";
import { PreviewToolbar } from "./preview-toolbar";
import { SectionList } from "./section-list";
import { useStudio } from "./studio-provider";

/** What the options panel is about. A number is a section of the open page. */
const AFTER_PAGE = ["footer", "floating", "chat"] as const;
type Selection = "page" | "brand" | "header" | (typeof AFTER_PAGE)[number] | number;

/** Puts back a whole earlier version of the site, colours and fonts included. */
export type RestoreSite = (version: Site) => void;

/** A whole website: its pages, the sections of each, and everything's options. */
export function SiteEditor({
  site,
  onChange: change,
  head,
  bar,
  foot,
}: {
  site: Site;
  onChange: (by: (site: Site) => Site) => void;
  /** Above the list of pages. */
  head: ReactNode;
  /** Above the preview. */
  bar?: ReactNode;
  /** Below the list of pages. */
  foot?: (restore: RestoreSite) => ReactNode;
}) {
  const { theme, wearTheme, scheme } = useStudio();
  const [pageId, setPageId] = useState("home");
  const [selection, setSelection] = useState<Selection>("page");
  const [show, setShow] = useState<PreviewTarget | null>(null);
  const page = site.pages.find((p) => p.id === pageId) ?? site.pages[0];
  const selected = typeof selection === "number" && !page.sections[selection] ? "page" : selection;

  const setSections = (by: (sections: SiteSection[]) => SiteSection[]) =>
    change((s) => updatePage(s, page.id, (p) => ({ ...p, sections: by(p.sections) })));

  // A site opens in its own colours and fonts; what the toolbar changes after
  // that belongs to the site.
  const worn = useRef<string | null>(null);
  useEffect(() => () => void (worn.current = null), []);
  useEffect(() => {
    if (worn.current !== site.id) {
      worn.current = site.id;
      wearTheme(site.theme);
    } else if (!same(theme, site.theme)) {
      change((s) => ({ ...s, theme }));
    }
    // Only the toolbar and opening another site matter here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [site.id, theme]);

  const openPage = (id: string, anchor?: string) => {
    setPageId(id);
    setSelection("page");
    setShow({ anchor });
  };
  const select = (next: Selection) => {
    setSelection(next);
    if (next === "header" || next === "brand") setShow({});
    else if (next === "footer") setShow({ section: page.sections.length + 1 });
    else if (typeof next === "number") setShow({ section: next + 1 });
  };

  const followLink = (href: string) => {
    const [path, anchor] = href.startsWith("#")
      ? [ANCHOR_PAGE[href] ?? "/", href.slice(1)]
      : href.replace(/\?[^#]*/, "").split("#");
    // "/services/teeth-whitening" is drawn by the page "/services/*".
    const target =
      site.pages.find((p) => p.path === path) ??
      site.pages.find((p) => p.record && path.startsWith(p.path.slice(0, -1)));
    if (target && target.id !== page.id) openPage(target.id, anchor);
    else if (target && href.startsWith("/")) setShow({ anchor });
    else announceLink(href, site.pages);
  };

  const addPage = (copyOf?: SitePage) => {
    const added: SitePage = {
      id: newPageId(),
      path: freePath(
        site,
        copyOf ? `${copyOf.path === "/" ? "/home" : copyOf.path}-copy` : "/page"
      ),
      title: copyOf
        ? { ar: `${copyOf.title.ar} (نسخة)`, en: `${copyOf.title.en} (copy)` }
        : { ar: "صفحة جديدة", en: "New page" },
      bare: copyOf?.bare,
      sections: copyOf?.sections ?? [],
    };
    change((s) => ({ ...s, pages: [...s.pages, added] }));
    openPage(added.id);
  };
  const restore: RestoreSite = (version) => {
    change(() => version);
    wearTheme(version.theme);
    openPage("home");
  };
  /** Deletes now, and offers a way back for a few seconds. */
  const removing = (message: string, by: (site: Site) => Site) => {
    const before = site;
    change(by);
    setSelection("page");
    toast(message, { action: { label: "تراجع", onClick: () => restore(before) } });
  };

  const sections = useMemo(() => {
    const frame = (section: SiteSection) => (page.bare ? { ...section, hidden: true } : section);
    return [
      frame(site.header),
      ...page.sections,
      ...[site.footer, site.floating, site.chat].map(frame),
    ];
  }, [site.header, site.footer, site.floating, site.chat, page.sections, page.bare]);
  const shown = useMemo(
    () =>
      page.record
        ? (recordPage(page.record, site.data) ?? { data: site.data, record: null })
        : { data: site.data, record: null },
    [page.record, site.data]
  );
  const scope = useMemo(() => ({ data: site.data, pages: site.pages }), [site.data, site.pages]);

  const current =
    selected === "page" || selected === "brand"
      ? null
      : typeof selected === "number"
        ? page.sections[selected]
        : site[selected];
  const component = current && getSiteComponent(current.component);
  /** The form a required page exists for: it can be restyled, not taken away. */
  const isEssential = (section: SiteSection) => {
    const component = getSiteComponent(section.component);
    return !!page.required && !!component && (component.group === "flows" || !!component.only);
  };
  const essential = !!current && isEssential(current);
  const setCurrent = (next: SiteSection) => {
    if (typeof selected === "number")
      setSections((list) => list.map((x, i) => (i === selected ? next : x)));
    else change((s) => ({ ...s, [selected]: next }));
  };

  return (
    <EditorScopeProvider value={scope}>
      <div className="flex flex-col lg:grid lg:h-full lg:grid-cols-[272px_minmax(0,1fr)_320px]">
        <aside
          aria-label="بنية الموقع"
          className="flex flex-col border-b border-border bg-card lg:min-h-0 lg:border-b-0 lg:border-e"
        >
          <div className="space-y-1.5 border-b border-border p-3">{head}</div>

          <div className="p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <button
              type="button"
              aria-current={selected === "brand" || undefined}
              onClick={() => select("brand")}
              className={cn(
                "mb-4 flex min-h-12 w-full items-center gap-3 rounded-lg border px-2.5 text-start font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                selected === "brand"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-foreground hover:bg-muted"
              )}
            >
              {theme.brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={theme.brand.logo}
                  alt=""
                  className="size-8 shrink-0 rounded-md bg-background object-contain p-0.5"
                />
              ) : (
                <BadgeCheck aria-hidden className="size-5 shrink-0 opacity-70" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-medium">هوية الموقع</span>
                <span className="block truncate text-xs opacity-75">
                  الشعار وأيقونة المتصفح وصورة المشاركة
                </span>
              </span>
            </button>
            <div className="flex items-center justify-between ps-1">
              <h2 className="font-sans text-xs text-muted-foreground">صفحات الموقع</h2>
              <Button variant="ghost" size="sm" onClick={() => addPage()}>
                <Plus />
                صفحة
              </Button>
            </div>
            <PageList
              pages={site.pages.filter((p) => !isSystem(p))}
              open={page.id}
              onOpen={openPage}
            />
            <h2 className="mb-1.5 ps-1 font-sans text-xs text-muted-foreground">
              الحجز والحساب (في كل موقع)
            </h2>
            <PageList pages={site.pages.filter(isSystem)} open={page.id} onOpen={openPage} />

            <h2 className="mb-1.5 ps-1 font-sans text-xs text-muted-foreground">
              أقسام «{page.title.ar}»
            </h2>
            {!page.bare && (
              <SharedRow
                label="الهيدر"
                selected={selected === "header"}
                onClick={() => select("header")}
              />
            )}
            {page.sections.length ? (
              <SectionList
                sections={page.sections}
                data={site.data}
                selected={typeof selected === "number" ? selected : null}
                onSelect={select}
                onMove={(from, to) => {
                  setSections((list) => {
                    const next = [...list];
                    next.splice(to, 0, ...next.splice(from, 1));
                    return next;
                  });
                  select(to);
                }}
                onToggle={(i) =>
                  isEssential(page.sections[i])
                    ? toast.info("هذا القسم هو أساس الصفحة، فلا يمكن إخفاؤه.")
                    : setSections((list) =>
                        list.map((x, n) => (n === i ? { ...x, hidden: !x.hidden } : x))
                      )
                }
              />
            ) : (
              <p className="rounded-lg border border-dashed border-border p-4 text-center font-sans text-sm text-muted-foreground">
                الصفحة فارغة. أضف أول قسم.
              </p>
            )}
            {!page.bare && (
              <>
                <SharedRow
                  label="الفوتر"
                  selected={selected === "footer"}
                  onClick={() => select("footer")}
                />
                {(["floating", "chat"] as const).map((key) => (
                  <SharedRow
                    key={key}
                    label={key === "chat" ? "فقاعة المحادثة" : "الأزرار العائمة"}
                    hidden={site[key].hidden}
                    selected={selected === key}
                    onClick={() => select(key)}
                    onToggle={() =>
                      change((s) => ({ ...s, [key]: { ...s[key], hidden: !s[key].hidden } }))
                    }
                  />
                ))}
              </>
            )}
          </div>

          <div className="space-y-2 border-t border-border p-3">
            <AddSectionDialog
              data={site.data}
              record={page.record}
              onAdd={(section) => {
                // After the selected section, or at the end.
                const at = typeof selected === "number" ? selected + 1 : page.sections.length;
                setSections((list) => list.toSpliced(at, 0, section));
                select(at);
              }}
            />
            {foot?.(restore)}
          </div>
        </aside>

        <section aria-label="المعاينة" className="flex min-w-0 flex-col lg:min-h-0">
          {bar}
          <PreviewToolbar />
          {scheme === "dark" && <DarkModeControl bar />}
          <PreviewFrame
            sections={sections}
            data={shown.data}
            record={shown.record}
            title={`${site.name}، ${page.title.ar}`}
            path={page.path}
            show={show}
            onLink={followLink}
            onSelect={(i) => {
              setSelection(
                i === 0 ? "header" : (AFTER_PAGE[i - page.sections.length - 1] ?? i - 1)
              );
            }}
          />
        </section>

        {component && current ? (
          <ConfigPanel
            key={`${page.id}-${selected}-${current.component}`}
            component={component}
            section={current}
            data={site.data}
            onChange={setCurrent}
            locked={essential ? ["screen"] : undefined}
            perScreen
            actions={
              typeof selected === "number" ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSections((list) => list.toSpliced(selected + 1, 0, current));
                      select(selected + 1);
                    }}
                  >
                    <Copy />
                    تكرار القسم
                  </Button>
                  {!essential && (
                    <Button
                      variant="ghost-destructive"
                      size="sm"
                      className="flex-1"
                      onClick={() =>
                        removing(`تم حذف «${component.name}»`, (s) =>
                          updatePage(s, page.id, (p) => ({
                            ...p,
                            sections: p.sections.toSpliced(selected, 1),
                          }))
                        )
                      }
                    >
                      <Trash2 />
                      حذف القسم
                    </Button>
                  )}
                </div>
              ) : undefined
            }
          />
        ) : selected === "brand" ? (
          <aside
            aria-label="هوية الموقع"
            className="border-t border-border bg-card lg:min-h-0 lg:overflow-y-auto lg:border-s lg:border-t-0"
          >
            <BrandSettings site={site} />
          </aside>
        ) : (
          <aside
            aria-label="إعدادات الصفحة"
            className="border-t border-border bg-card lg:min-h-0 lg:overflow-y-auto lg:border-s lg:border-t-0"
          >
            <PageSettings
              key={page.id}
              site={site}
              page={page}
              onChange={change}
              onDuplicate={() => addPage(page)}
              onDelete={() =>
                removing(`تم حذف صفحة «${page.title.ar}»`, (s) => removePage(s, page))
              }
            />
          </aside>
        )}
      </div>
    </EditorScopeProvider>
  );
}

/** Booking and the account screens, listed apart from what the clinic writes. */
const isSystem = (p: SitePage) => !!p.required && p.path !== "/" && !p.record;

function PageList({
  pages,
  open,
  onOpen,
}: {
  pages: SitePage[];
  open: string;
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="mb-5 space-y-0.5">
      {pages.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            aria-current={p.id === open ? "page" : undefined}
            onClick={() => onOpen(p.id)}
            className={cn(
              "flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-start font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
              p.id === open
                ? "bg-muted font-medium text-foreground"
                : "text-foreground hover:bg-muted/60"
            )}
          >
            <span className="truncate">{p.title.ar || p.path}</span>
            {p.required && (
              <Lock aria-label="صفحة أساسية" className="size-3 shrink-0 text-muted-foreground" />
            )}
            <span dir="ltr" className="ms-auto truncate text-xs text-muted-foreground">
              {p.path}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** What is the same on every page, so it never moves. */
function SharedRow({
  label,
  selected,
  hidden = false,
  onClick,
  onToggle,
}: {
  label: string;
  selected: boolean;
  hidden?: boolean;
  onClick: () => void;
  /** Present only for what a site can do without. */
  onToggle?: () => void;
}) {
  return (
    <div
      className={cn(
        "my-0.5 flex items-center rounded-lg transition-colors",
        selected ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
      )}
    >
      <button
        type="button"
        aria-current={selected || undefined}
        onClick={onClick}
        className={cn(
          "flex min-h-11 min-w-0 flex-1 items-center justify-between rounded-lg pe-3 ps-6 font-sans text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
          hidden && "opacity-60"
        )}
      >
        {label}
        <span className="text-xs opacity-75">{hidden ? "مخفية" : "في كل الصفحات"}</span>
      </button>
      {onToggle && (
        <Button
          variant="ghost"
          size="icon"
          className="text-current hover:bg-transparent hover:text-current"
          aria-label={hidden ? `إظهار ${label}` : `إخفاء ${label}`}
          onClick={onToggle}
        >
          {hidden ? <EyeOff /> : <Eye />}
        </Button>
      )}
    </div>
  );
}
