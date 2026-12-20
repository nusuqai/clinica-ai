"use client";

import {
  ArrowRight,
  Check,
  CloudOff,
  Database,
  EyeIcon,
  History,
  Loader2,
  MoreHorizontal,
  Rocket,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Site, SiteData, SiteDesign } from "@/lib/website/types";
import {
  publishWebsiteAction,
  renewWebsitePreviewAction,
  saveWebsiteDraftAction,
  unpublishWebsiteAction,
} from "@/server/actions/website";
import type { WebsiteState } from "@/server/services/website";
import type { MediaItem } from "@/server/services/websiteMedia";
import { copyJson } from "./copy-json";
import { ClinicMedia } from "./media-library";
import { SiteEditor } from "./site-editor";
import { VersionsDialog } from "./versions-dialog";

const designOf = ({
  id: _id,
  name: _name,
  description: _description,
  data: _data,
  ...design
}: Site): SiteDesign => design;

type SaveState =
  | { is: "saved" }
  | { is: "waiting" }
  | { is: "saving" }
  /** Nothing is lost: the next change, or the button, tries again. */
  | { is: "failed"; why: string };

/** Pause in typing before the draft is saved. */
const SAVE_AFTER = 1200;

/** One clinic's website: edits save themselves as a draft; publishing is a button. */
export function ClinicSiteWorkspace({
  website,
  data,
  media,
  siteUrl,
}: {
  website: WebsiteState;
  data: SiteData;
  media: MediaItem[];
  siteUrl: string;
}) {
  const confirm = useConfirm();
  const { clinic } = website;
  const [site, setSite] = useState<Site>(() => ({
    ...website.design,
    id: clinic.id,
    name: clinic.name,
    description: "",
    data,
  }));
  const [save, setSave] = useState<SaveState>({ is: "saved" });
  const [live, setLive] = useState(website.live);
  const [changed, setChanged] = useState(website.changed);
  const [previewKey, setPreviewKey] = useState(website.previewKey);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState(false);
  /** Goes up when another version takes the place of the draft: the editor starts again. */
  const [opened, setOpened] = useState(0);

  const design = useMemo(() => designOf(site), [site]);
  const revision = useRef(website.revision);
  const latest = useRef(design);
  const stored = useRef(JSON.stringify(design));
  const running = useRef<Promise<boolean> | null>(null);

  /** Saves what is on screen. One at a time, so revisions stay in order. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (running.current) await running.current;
    const text = JSON.stringify(latest.current);
    if (text === stored.current) {
      setSave({ is: "saved" });
      return true;
    }
    setSave({ is: "saving" });
    running.current = (async () => {
      try {
        const result = await saveWebsiteDraftAction(clinic.id, JSON.parse(text), revision.current);
        if (!result.ok) {
          setSave({ is: "failed", why: result.error });
          return false;
        }
        revision.current = result.data.revision;
        stored.current = text;
        setChanged(true);
        setSave({ is: JSON.stringify(latest.current) === text ? "saved" : "waiting" });
        return true;
      } catch {
        setSave({ is: "failed", why: "تعذّر الاتصال. تحقق من الإنترنت ثم أعد المحاولة." });
        return false;
      }
    })();
    const done = await running.current;
    running.current = null;
    return done;
  }, [clinic.id]);

  useEffect(() => {
    latest.current = design;
    if (JSON.stringify(design) === stored.current) return;
    setSave({ is: "waiting" });
    const timer = setTimeout(flush, SAVE_AFTER);
    return () => clearTimeout(timer);
  }, [design, flush]);

  // Leaving inside the dashboard saves at once; closing the tab asks first.
  useEffect(() => {
    const ask = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(latest.current) !== stored.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => {
      window.removeEventListener("beforeunload", ask);
      if (JSON.stringify(latest.current) !== stored.current) void flush();
    };
  }, [flush]);

  const publish = async () => {
    setBusy(true);
    try {
      if (!(await flush())) return;
      const result = await publishWebsiteAction(clinic.id, revision.current);
      if (!result.ok) return void toast.error(result.error);
      setLive({ number: result.data.number, publishedAt: new Date().toISOString() });
      setChanged(false);
      toast.success(`تم نشر النسخة ${result.data.number}`, {
        action: { label: "افتح الموقع", onClick: () => window.open(siteUrl, "_blank") },
      });
    } catch {
      toast.error("تعذّر النشر. أعد المحاولة.");
    } finally {
      setBusy(false);
    }
  };

  const previewUrl = `${siteUrl}/preview/${previewKey}`;

  return (
    <ClinicMedia clinicId={clinic.id} initial={media}>
      <SiteEditor
        key={opened}
        site={site}
        onChange={setSite}
        head={
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="icon-sm">
              <Link href="/platform/website/clinics" aria-label="كل مواقع العيادات">
                <ArrowRight />
              </Link>
            </Button>
            <div className="min-w-0">
              <p className="truncate font-sans text-sm font-medium text-foreground">
                {clinic.name}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {live ? `منشور، نسخة ${live.number}` : "لم يُنشر بعد"}
              </p>
            </div>
          </div>
        }
        bar={
          <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
            <SaveNote state={save} onRetry={flush} />
            <div className="ms-auto flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  // Opened first: browsers block a window that comes after waiting.
                  const tab = window.open("about:blank", "_blank");
                  await flush();
                  if (tab) tab.location.href = previewUrl;
                }}
              >
                <EyeIcon />
                معاينة
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/platform/website/clinics/${clinic.id}/content`}>
                  <Database />
                  المحتوى
                </Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setHistory(true)}>
                <History />
                النسخ
              </Button>
              <Button
                size="sm"
                loading={busy}
                disabled={!changed && save.is === "saved"}
                onClick={publish}
              >
                <Rocket />
                {changed || save.is !== "saved" ? "نشر" : "منشور"}
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="خيارات أخرى">
                    <MoreHorizontal />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" dir="rtl" className="w-64 p-1.5">
                  <MenuButton
                    onClick={async () => {
                      await navigator.clipboard.writeText(previewUrl);
                      toast.success("تم نسخ رابط المعاينة. يفتح المسودة لكل من معه الرابط.");
                    }}
                  >
                    نسخ رابط المعاينة
                  </MenuButton>
                  <MenuButton
                    onClick={async () => {
                      setPreviewKey(await renewWebsitePreviewAction(clinic.id));
                      toast.success("رابط المعاينة الجديد جاهز، والقديم لم يعد يعمل.");
                    }}
                  >
                    إيقاف رابط المعاينة القديم
                  </MenuButton>
                  <MenuButton onClick={() => copyJson(design, "تم نسخ وصف الموقع")}>
                    نسخ JSON
                  </MenuButton>
                  {live && (
                    <MenuButton
                      destructive
                      onClick={() =>
                        confirm({
                          title: "إيقاف الموقع",
                          description:
                            "سيرى الزوار صفحة العيادة الأساسية بدلًا من هذا الموقع. المسودة والنسخ تبقى محفوظة.",
                          confirmText: "إيقاف الموقع",
                          onConfirm: async () => {
                            await unpublishWebsiteAction(clinic.id);
                            setLive(null);
                            setChanged(true);
                          },
                        })
                      }
                    >
                      إيقاف الموقع
                    </MenuButton>
                  )}
                </PopoverContent>
              </Popover>
            </div>
          </div>
        }
      />
      <VersionsDialog
        clinicId={clinic.id}
        open={history}
        onOpenChange={setHistory}
        beforeRestore={flush}
        onRestored={(restored) => {
          revision.current = restored.revision;
          stored.current = JSON.stringify(restored.design);
          latest.current = restored.design;
          setSite((s) => ({ ...s, ...restored.design }));
          setChanged(true);
          setSave({ is: "saved" });
          setOpened((n) => n + 1);
        }}
      />
    </ClinicMedia>
  );
}

function SaveNote({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state.is === "failed")
    return (
      <div
        role="alert"
        className="flex min-w-0 items-center gap-2 font-sans text-sm text-destructive"
      >
        <CloudOff className="size-4 shrink-0" />
        <span className="line-clamp-2">لم يُحفظ. {state.why}</span>
        <Button variant="outline" size="sm" onClick={onRetry}>
          إعادة
        </Button>
      </div>
    );
  return (
    <p role="status" className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
      {state.is === "saved" ? (
        <Check className="size-4" />
      ) : (
        <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
      )}
      {state.is === "saved" ? "المسودة محفوظة" : "جارٍ الحفظ…"}
    </p>
  );
}

function MenuButton({
  destructive = false,
  onClick,
  children,
}: {
  destructive?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant={destructive ? "ghost-destructive" : "ghost"}
      size="sm"
      className="w-full justify-start"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
