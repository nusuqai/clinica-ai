"use client";

import { ArrowRight, ChevronDown, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CONTENT, CONTENT_KINDS, type ContentKind, type ContentRow } from "@/lib/website/content";
import { same } from "@/lib/website/same";
import type { SiteData } from "@/lib/website/types";
import { deleteMediaAction, renameMediaAction, saveContentAction } from "@/server/actions/website";
import type { WebsiteContent } from "@/server/services/websiteContent";
import type { MediaItem } from "@/server/services/websiteMedia";
import { EditorScopeProvider } from "./editor-scope";
import { FoldingList } from "./list-controls";
import { Thumb } from "./media-control";
import { ClinicMedia } from "./media-library";
import { RecordFields } from "./own-data-control";

type Tab = ContentKind | "media";
const TABS: { value: Tab; label: string }[] = [
  ...CONTENT_KINDS.map((value) => ({ value, label: CONTENT[value].label })),
  { value: "media", label: "الصور والفيديو" },
];

export function ContentWorkspace({
  clinic,
  content,
  data,
  media,
}: {
  clinic: { id: string; name: string };
  content: WebsiteContent;
  data: SiteData;
  media: MediaItem[];
}) {
  const [tab, setTab] = useState<Tab>("clinic");
  const [dirty, setDirty] = useState(false);
  const confirm = useConfirm();
  const scope = useMemo(() => ({ data, pages: [] }), [data]);

  const go = async (next: Tab) => {
    if (
      dirty &&
      !(await confirm({
        title: "تعديلات لم تُحفظ",
        description: "الانتقال الآن يلغي ما كتبته في هذه الصفحة.",
        confirmText: "إلغاء التعديلات",
        cancelText: "البقاء هنا",
      }))
    )
      return;
    setDirty(false);
    setTab(next);
  };

  return (
    <ClinicMedia clinicId={clinic.id} initial={media}>
      <EditorScopeProvider value={scope}>
        <div className="mx-auto grid w-full max-w-5xl gap-6 p-4 md:grid-cols-[200px_minmax(0,1fr)] md:p-8">
          <div className="space-y-3">
            <Button asChild variant="ghost" size="sm" className="-ms-2">
              <Link href={`/platform/website/clinics/${clinic.id}`}>
                <ArrowRight />
                تصميم الموقع
              </Link>
            </Button>
            <div>
              <h2 className="font-heading text-lg font-bold text-foreground">محتوى الموقع</h2>
              <p className="font-sans text-xs text-muted-foreground">{clinic.name}</p>
            </div>
            <nav aria-label="أنواع المحتوى" className="flex flex-wrap gap-0.5 md:flex-col">
              {TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  aria-current={t.value === tab ? "page" : undefined}
                  onClick={() => t.value !== tab && go(t.value)}
                  className={cn(
                    "min-h-10 rounded-lg px-3 text-start font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                    t.value === tab
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
          {tab === "media" ? (
            <MediaList clinicId={clinic.id} media={media} />
          ) : (
            <ContentForm
              // Saved rows come back with their own ids, so the form starts again.
              key={`${tab}-${content[tab].map((r) => r.id).join()}`}
              clinicId={clinic.id}
              kind={tab}
              saved={content[tab]}
              onDirty={setDirty}
            />
          )}
        </div>
      </EditorScopeProvider>
    </ClinicMedia>
  );
}

function ContentForm({
  clinicId,
  kind,
  saved,
  onDirty,
}: {
  clinicId: string;
  kind: ContentKind;
  saved: ContentRow[];
  onDirty: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const schema = CONTENT[kind];
  const [rows, setRows] = useState(saved);
  const [base, setBase] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const dirty = !same(rows, base);

  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  const submit = () =>
    start(async () => {
      try {
        const known = saved.map((r) => r.id);
        const result = await saveContentAction(clinicId, kind, rows, known);
        setProblem(result.ok ? null : result.error);
        if (!result.ok) return;
        setBase(rows);
        toast.success("تم الحفظ. يظهر على الموقع خلال دقيقة.");
        router.refresh();
      } catch {
        setProblem("تعذّر الحفظ. تحقق من الإنترنت ثم أعد المحاولة.");
      }
    });

  const source = schema.fields.find((f) => f.key === schema.title);
  const titleOf = (row: ContentRow) =>
    source?.kind === "select"
      ? (source.options.find((o) => o.value === row[schema.title])?.label ?? "")
      : String(row[schema.title] ?? "");
  const fieldsOf = (row: ContentRow, name: string, update: (next: ContentRow) => void) => (
    <RecordFields
      fields={schema.fields}
      value={row}
      name={name}
      onChange={(next) => update(next as ContentRow)}
    />
  );
  /** One image, or the first of several. */
  const coverOf = (value: unknown) =>
    ((Array.isArray(value) ? value[0] : value) as string | null | undefined) ?? null;
  const leadOf = schema.picture
    ? (row: ContentRow) => (
        <Thumb
          kind="image"
          url={coverOf(row[schema.picture!])}
          className="size-9 shrink-0 rounded-md"
        />
      )
    : undefined;

  return (
    <section aria-label={schema.label} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-bold text-foreground">{schema.label}</h3>
          <p className="mt-0.5 font-sans text-sm leading-relaxed text-muted-foreground">
            {schema.hint}
          </p>
        </div>
        <Button loading={busy} disabled={!dirty} onClick={submit}>
          حفظ
        </Button>
      </div>
      {problem && (
        <p role="alert" className="font-sans text-sm text-destructive">
          {problem}
        </p>
      )}
      {kind === "clinic" ? (
        <div className="rounded-xl border border-border bg-card p-4">
          {fieldsOf(rows[0], schema.noun, (next) => setRows([next]))}
        </div>
      ) : schema.owned ? (
        <div className="rounded-xl bg-card">
          <FoldingList
            value={rows}
            max={300}
            noun={schema.noun}
            empty="لا شيء بعد. القسم الذي يعرض هذه القائمة يبقى مخفيًا حتى تضيف أول عنصر."
            titleOf={titleOf}
            leadOf={leadOf}
            create={() => ({ id: `new-${crypto.randomUUID()}`, ...schema.create!() })}
            onChange={setRows}
          >
            {(row, i, update) => fieldsOf(row, `${schema.noun} ${i + 1}`, update)}
          </FoldingList>
        </div>
      ) : rows.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {rows.map((row, i) => (
            <FixedRow key={row.id} title={titleOf(row)} lead={leadOf?.(row)}>
              {fieldsOf(row, titleOf(row), (next) =>
                setRows((all) => all.map((x, n) => (n === i ? next : x)))
              )}
            </FixedRow>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-10 text-center font-sans text-sm text-muted-foreground">
          لا يوجد {schema.noun} بعد. تُضاف من لوحة تحكم العيادة.
        </p>
      )}
    </section>
  );
}

/** A record that comes from the clinic's dashboard: edited here, never added or removed. */
function FixedRow({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="p-1.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 text-start font-sans text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
        {lead}
        <span className="truncate">{title}</span>
      </button>
      {open && <div className="px-2 pb-3 pt-2">{children}</div>}
    </li>
  );
}

const size = (bytes: number | null) =>
  bytes === null
    ? null
    : bytes > 1024 * 1024
      ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
      : `${Math.max(1, Math.round(bytes / 1024))} KB`;

function MediaList({ clinicId, media }: { clinicId: string; media: MediaItem[] }) {
  const confirm = useConfirm();
  const router = useRouter();
  // Names being typed. The rows themselves come from the server.
  const [names, setNames] = useState<Record<string, string>>({});

  const rename = async (m: MediaItem, label: string) => {
    if (label === m.label) return;
    try {
      await renameMediaAction(clinicId, m.id, label);
      router.refresh();
    } catch {
      toast.error("تعذّر حفظ الوصف. أعد المحاولة.");
    }
  };

  return (
    <section aria-label="الصور والفيديو" className="min-w-0 space-y-4">
      <div>
        <h3 className="font-heading text-base font-bold text-foreground">الصور والفيديو</h3>
        <p className="mt-0.5 font-sans text-sm leading-relaxed text-muted-foreground">
          كل ما رُفع لهذا الموقع. وصف الصورة تقرؤه محركات البحث وقارئات الشاشة، فاكتب ما يظهر فيها.
        </p>
      </div>
      {media.length ? (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {media.map((m) => (
            <li key={m.id} className="flex items-center gap-3 p-3">
              <Thumb kind={m.kind} url={m.url} className="size-16 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1">
                <Input
                  aria-label={`وصف ${m.label || "الملف"}`}
                  placeholder="ماذا يظهر هنا؟"
                  value={names[m.id] ?? m.label}
                  onChange={(e) => setNames((all) => ({ ...all, [m.id]: e.target.value }))}
                  onBlur={(e) => rename(m, e.target.value.trim())}
                />
                <p dir="ltr" className="truncate text-end font-sans text-xs text-muted-foreground">
                  {m.linked
                    ? m.url
                    : [m.width && `${m.width} × ${m.height}`, size(m.sizeBytes)]
                        .filter(Boolean)
                        .join(", ")}
                </p>
              </div>
              <Button
                variant="ghost-destructive"
                size="icon"
                aria-label={`حذف ${m.label || "الملف"}`}
                onClick={() =>
                  confirm({
                    title: "حذف الملف",
                    description: `حذف «${m.label || "الملف"}» من مكتبة الموقع؟`,
                    warning: "لو كانت نسخة منشورة قديمة تستخدمه، فلن يظهر عند استرجاعها.",
                    confirmText: "حذف",
                    onConfirm: async () => {
                      const result = await deleteMediaAction(clinicId, m.id);
                      if (!result.ok) return { error: result.error };
                      router.refresh();
                    },
                  })
                }
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-10 text-center font-sans text-sm text-muted-foreground">
          لا توجد ملفات بعد. ارفعها من أي خانة صورة أو فيديو في التصميم أو المحتوى.
        </p>
      )}
    </section>
  );
}
