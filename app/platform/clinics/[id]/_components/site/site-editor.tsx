"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  History,
  LayoutList,
  Link2Off,
  Monitor,
  RefreshCw,
  MoreHorizontal,
  Palette,
  Settings2,
  Smartphone,
  TextCursorInput,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Hint } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { clinicUrl } from "@/lib/clinic-url";
import type { Locale, SiteDocument } from "@/lib/site/schema";
import { SECTIONS, type SiteClinicKind } from "@/lib/site/sections";
import {
  listSiteVersionsAction,
  publishSiteAction,
  restoreSiteVersionAction,
  rotateSitePreviewTokenAction,
  saveSiteDraftAction,
  switchSiteTemplateAction,
  unpublishSiteAction,
} from "@/server/actions/site";
import type { SiteState, SiteVersionInfo } from "@/server/services/site";
import type { FieldContext } from "./fields";
import { ContentPanel, type SiteContent } from "./panel-content";
import { DesignPanel } from "./panel-design";
import { SectionsPanel } from "./panel-sections";
import { SettingsPanel } from "./panel-settings";

// The website builder's workspace: the tools on one side, the site itself on
// the other. Every change is saved to the draft a moment after it is made and
// the preview reloads; visitors see nothing until "نشر".

type SaveState = "idle" | "dirty" | "saving" | "error";
type Device = "desktop" | "mobile";

const DEVICE_WIDTH: Record<Device, number> = { desktop: 1280, mobile: 390 };
const LOCALE_SHORT: Record<Locale, string> = { ar: "ع", en: "EN" };

const dateTime = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" });

/** The preview, drawn at a real screen width and scaled to fit the canvas. */
function Preview({ src, device }: { src: string; device: Device }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [loading, setLoading] = useState(true);
  const [seen, setSeen] = useState(src);
  if (seen !== src) {
    setSeen(src);
    setLoading(true);
  }

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = DEVICE_WIDTH[device];
  const scale = size.w ? Math.min(1, size.w / width) : 1;
  return (
    // Laid out left-to-right so the scaled frame can be placed by `left`.
    <div ref={box} dir="ltr" className="relative h-full w-full overflow-hidden">
      {size.w > 0 && (
        <iframe
          key={device}
          src={src}
          title="معاينة الموقع"
          onLoad={() => setLoading(false)}
          className={cn(
            "absolute top-0 origin-top-left border-0 bg-white",
            device === "mobile" && "rounded-[1.75rem] shadow-[0_0_0_1px_hsl(var(--border))]"
          )}
          style={{
            width,
            height: size.h / scale,
            left: (size.w - width * scale) / 2,
            transform: `scale(${scale})`,
          }}
        />
      )}
      {loading && (
        <span className="absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 font-sans text-xs text-muted-foreground">
          <Spinner className="h-3.5 w-3.5" />
          تحديث المعاينة
        </span>
      )}
    </div>
  );
}

function SaveBadge({ state }: { state: SaveState }) {
  const text =
    state === "saving"
      ? "جارٍ الحفظ…"
      : state === "dirty"
        ? "تغييرات لم تُحفظ بعد"
        : state === "error"
          ? "تعذّر الحفظ"
          : "حُفظت المسودة";
  return (
    <span
      aria-live="polite"
      className={cn(
        "flex items-center gap-1.5 font-sans text-xs",
        state === "error" ? "text-red-600" : "text-muted-foreground"
      )}
    >
      {state === "saving" && <Spinner className="h-3 w-3" />}
      {state === "idle" && <Check className="h-3.5 w-3.5" />}
      {text}
    </span>
  );
}

export function SiteEditor({
  clinic,
  initial,
  initialContent,
  sources,
}: {
  clinic: { id: string; slug: string; name: string; kind: SiteClinicKind };
  initial: SiteState;
  initialContent: SiteContent;
  sources: Pick<FieldContext["sources"], "packages" | "branches">;
}) {
  const confirm = useConfirm();
  const [doc, setDoc] = useState<SiteDocument>(initial.draft);
  const [meta, setMeta] = useState(initial);
  const [content, setContent] = useState(initialContent);
  const [save, setSave] = useState<SaveState>("idle");
  const [busy, setBusy] = useState<"publish" | "template" | null>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [previewLocale, setPreviewLocale] = useState<Locale>(initial.draft.locales.default);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [versions, setVersions] = useState<SiteVersionInfo[] | null>(null);

  // ── Autosave: one request at a time, always with the newest document. ──────
  const latest = useRef(doc);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);

  const flush = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setSave("saving");
    const snapshot = latest.current;
    const res = await saveSiteDraftAction({ clinicId: clinic.id, document: snapshot });
    inFlight.current = false;
    if (!res.ok) {
      setSave("error");
      toast.error(res.error);
      return;
    }
    setMeta(res.data);
    setPreviewVersion((v) => v + 1);
    // Edited again while the request was out: save that too.
    if (latest.current !== snapshot) void flush();
    else setSave("idle");
  }, [clinic.id]);

  const update = useCallback(
    (change: (doc: SiteDocument) => SiteDocument) => {
      const next = change(latest.current);
      latest.current = next;
      setDoc(next);
      setSave("dirty");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 900);
    },
    [flush]
  );

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  // Leaving with an unsaved change asks first.
  useEffect(() => {
    if (save === "idle") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  /** Takes a document that came back from the server as the one being edited. */
  function adopt(state: SiteState) {
    latest.current = state.draft;
    setDoc(state.draft);
    setMeta(state);
    setSave("idle");
    setPreviewVersion((v) => v + 1);
    if (!state.draft.locales.enabled.includes(previewLocale))
      setPreviewLocale(state.draft.locales.default);
  }

  // ── What the field editors need ────────────────────────────────────────────
  const fieldCtx = useMemo<FieldContext>(
    () => ({
      clinicId: clinic.id,
      locales: doc.locales.enabled,
      sources: {
        ...sources,
        services: content.services,
        doctors: content.doctors,
        faqs: content.faqs.map((f) => ({ id: f.id, name: f.question.ar || f.question.en || "" })),
        testimonials: content.testimonials.map((t) => ({ id: t.id, name: t.authorName })),
      },
      sectionOptions: doc.sections.map((s) => ({ id: s.id, label: SECTIONS[s.type].label })),
    }),
    [clinic.id, doc.locales.enabled, doc.sections, sources, content]
  );

  const shownLocale = doc.locales.enabled.includes(previewLocale)
    ? previewLocale
    : doc.locales.default;
  const previewPath = `/site-preview/${meta.previewToken}/${shownLocale}`;
  const previewUrl = clinicUrl(clinic.slug, previewPath);
  const liveUrl = clinicUrl(clinic.slug, "/");
  const published = meta.status === "PUBLISHED";

  // ── Actions ────────────────────────────────────────────────────────────────
  async function publish() {
    setBusy("publish");
    const res = await publishSiteAction({ clinicId: clinic.id });
    setBusy(null);
    if (!res.ok) return void toast.error(res.error);
    setMeta(res.data);
    setVersions(null);
    toast.success("نُشر الموقع، وهو الآن ما يراه الزوار.");
  }

  async function unpublish() {
    const ok = await confirm({
      title: "إلغاء نشر الموقع",
      description: "لن يرى الزوار هذا الموقع بعد الآن.",
      warning: "تظهر مكانه صفحة «قيد الإنشاء» أو الصفحة القديمة للعيادة. المسودة تبقى كما هي.",
      confirmText: "إلغاء النشر",
    });
    if (!ok) return;
    const res = await unpublishSiteAction({ clinicId: clinic.id });
    if (res.ok) setMeta(res.data);
    else toast.error(res.error);
  }

  async function switchTemplate(templateKey: string): Promise<boolean> {
    setBusy("template");
    const res = await switchSiteTemplateAction({ clinicId: clinic.id, templateKey });
    setBusy(null);
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    adopt(res.data);
    return true;
  }

  async function restore(version: SiteVersionInfo) {
    const ok = await confirm({
      title: "استرجاع نسخة",
      description: <>استرجاع النسخة رقم {version.number} كمسودة؟</>,
      warning: "تُستبدل المسودة الحالية بها. الموقع المنشور لا يتغيّر حتى تضغط «نشر».",
      confirmText: "استرجاع",
      destructive: false,
    });
    if (!ok) return;
    const res = await restoreSiteVersionAction({ clinicId: clinic.id, versionId: version.id });
    if (res.ok) adopt(res.data);
    else toast.error(res.error);
  }

  async function rotateLink() {
    const ok = await confirm({
      title: "تجديد رابط المعاينة",
      description: "يُنشأ رابط معاينة جديد.",
      warning: "الرابط الذي أرسلته من قبل يتوقف عن العمل.",
      confirmText: "تجديد الرابط",
    });
    if (!ok) return;
    const res = await rotateSitePreviewTokenAction({ clinicId: clinic.id });
    if (res.ok) setMeta(res.data);
    else toast.error(res.error);
  }

  async function copyPreviewLink() {
    try {
      await navigator.clipboard.writeText(previewUrl);
      toast.success("نُسخ رابط المعاينة.");
    } catch {
      toast.error("تعذّر النسخ. افتح المعاينة وانسخ الرابط من المتصفح.");
    }
  }

  const settled = save === "idle";

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      {/* ── Bar: where the site stands, and the way to publish it ── */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn("h-2 w-2 rounded-full", published ? "bg-emerald-500" : "bg-amber-500")}
          />
          <span className="font-heading text-sm font-semibold text-foreground">
            {published ? "منشور" : "مسودة — غير منشور"}
          </span>
          {published && meta.hasUnpublishedChanges && (
            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-sans text-[11px] font-medium text-amber-900">
              تغييرات لم تُنشر
            </span>
          )}
        </div>
        <SaveBadge state={save} />

        <div className="ms-auto flex items-center gap-2">
          {doc.locales.enabled.length > 1 && (
            <ToggleGroup
              type="single"
              size="sm"
              aria-label="لغة المعاينة"
              value={shownLocale}
              onValueChange={(l) => l && setPreviewLocale(l as Locale)}
              className="rounded-lg border border-border bg-muted/40 p-0.5"
            >
              {doc.locales.enabled.map((l) => (
                <ToggleGroupItem
                  key={l}
                  value={l}
                  className="h-7 min-w-8 rounded-md px-2 text-xs data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
                >
                  {LOCALE_SHORT[l]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ToggleGroup
            type="single"
            size="sm"
            aria-label="حجم الشاشة"
            value={device}
            onValueChange={(d) => d && setDevice(d as Device)}
            className="rounded-lg border border-border bg-muted/40 p-0.5"
          >
            <ToggleGroupItem
              value="desktop"
              aria-label="حاسوب"
              className="h-7 min-w-8 rounded-md px-2 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              <Monitor />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="mobile"
              aria-label="جوال"
              className="h-7 min-w-8 rounded-md px-2 data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm"
            >
              <Smartphone />
            </ToggleGroupItem>
          </ToggleGroup>

          <Hint label="نسخ رابط المعاينة لإرساله للعيادة">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="نسخ رابط المعاينة"
              onClick={copyPreviewLink}
            >
              <Copy />
            </Button>
          </Hint>
          <Hint label="فتح المعاينة في نافذة جديدة">
            <Button asChild variant="ghost" size="icon">
              <a href={previewUrl} target="_blank" rel="noreferrer" aria-label="فتح المعاينة">
                <ExternalLink />
              </a>
            </Button>
          </Hint>

          <Popover
            onOpenChange={(open) => {
              if (open && !versions)
                void listSiteVersionsAction({ clinicId: clinic.id }).then(setVersions);
            }}
          >
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="خيارات أخرى">
                <MoreHorizontal />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-2">
              {published && (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-sans text-[13px] text-foreground hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  فتح الموقع المنشور
                </a>
              )}
              <button
                type="button"
                onClick={rotateLink}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start font-sans text-[13px] text-foreground hover:bg-muted"
              >
                <RefreshCw className="h-4 w-4 text-muted-foreground" />
                تجديد رابط المعاينة
              </button>
              {published && (
                <button
                  type="button"
                  onClick={unpublish}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-start font-sans text-[13px] text-red-600 hover:bg-red-50"
                >
                  <Link2Off className="h-4 w-4" />
                  إلغاء نشر الموقع
                </button>
              )}
              <div className="mt-2 border-t border-border pt-2">
                <p className="flex items-center gap-2 px-2 pb-1 font-sans text-[11px] font-medium text-muted-foreground">
                  <History className="h-3.5 w-3.5" />
                  النسخ المنشورة
                </p>
                {versions === null ? (
                  <p className="px-2 py-1.5 font-sans text-xs text-muted-foreground">
                    جارٍ التحميل…
                  </p>
                ) : versions.length === 0 ? (
                  <p className="px-2 py-1.5 font-sans text-xs text-muted-foreground">
                    لم يُنشر الموقع بعد.
                  </p>
                ) : (
                  <ul className="max-h-52 overflow-y-auto">
                    {versions.map((v) => (
                      <li key={v.id} className="flex items-center justify-between gap-2 px-2 py-1">
                        <span className="flex min-w-0 items-baseline gap-2 font-sans text-xs">
                          <bdi className="font-semibold tabular-nums text-foreground">
                            نسخة {v.number}
                          </bdi>
                          <bdi className="truncate text-muted-foreground">
                            {dateTime.format(new Date(v.createdAt))}
                          </bdi>
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => restore(v)}
                        >
                          استرجاع
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </PopoverContent>
          </Popover>

          <Button
            type="button"
            size="sm"
            className="h-9 px-4 text-sm"
            loading={busy === "publish"}
            disabled={!settled || (published && !meta.hasUnpublishedChanges)}
            onClick={publish}
          >
            {published ? "نشر التغييرات" : "نشر الموقع"}
          </Button>
        </div>
      </div>

      {/* ── Tools beside the site ── */}
      <div className="grid h-[calc(100dvh-18.75rem)] min-h-[560px] grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)]">
        <Tabs
          defaultValue="sections"
          dir="rtl"
          className="flex min-h-0 flex-col border-border max-lg:border-b lg:border-e"
        >
          <TabsList className="m-3 mb-0 grid w-auto grid-cols-4">
            <TabsTrigger value="sections" className="px-1 text-xs">
              <LayoutList />
              الأقسام
            </TabsTrigger>
            <TabsTrigger value="design" className="px-1 text-xs">
              <Palette />
              التصميم
            </TabsTrigger>
            <TabsTrigger value="content" className="px-1 text-xs">
              <TextCursorInput />
              المحتوى
            </TabsTrigger>
            <TabsTrigger value="settings" className="px-1 text-xs">
              <Settings2 />
              الإعدادات
            </TabsTrigger>
          </TabsList>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <TabsContent value="sections" className="mt-0">
              <SectionsPanel
                doc={doc}
                kind={clinic.kind}
                ctx={fieldCtx}
                onChange={(sections) => update((d) => ({ ...d, sections }))}
              />
            </TabsContent>
            <TabsContent value="design" className="mt-0">
              <DesignPanel
                doc={doc}
                kind={clinic.kind}
                switching={busy === "template"}
                onTheme={(theme) => update((d) => ({ ...d, theme }))}
                onMotion={(motion) =>
                  update((d) => ({ ...d, settings: { ...d.settings, motion } }))
                }
                onSwitchTemplate={switchTemplate}
              />
            </TabsContent>
            <TabsContent value="content" className="mt-0">
              <ContentPanel
                clinicId={clinic.id}
                locales={doc.locales.enabled}
                content={content}
                onContent={(next) => {
                  setContent(next);
                  setPreviewVersion((v) => v + 1);
                }}
              />
            </TabsContent>
            <TabsContent value="settings" className="mt-0">
              <SettingsPanel
                doc={doc}
                clinicId={clinic.id}
                clinicName={clinic.name}
                onChange={(change) => update((d) => ({ ...d, ...change }))}
              />
            </TabsContent>
          </div>
        </Tabs>

        {/* The canvas: the one thing on this screen that is the site itself. */}
        <div className={cn("min-h-[420px] bg-muted/50", device === "mobile" ? "p-5" : "p-0")}>
          <Preview src={`${previewUrl}?v=${previewVersion}`} device={device} />
        </div>
      </div>
    </div>
  );
}
