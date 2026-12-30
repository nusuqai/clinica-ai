"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Paperclip, Plus, Send, Trash2, Wifi, WifiOff, X } from "lucide-react";
import { toast } from "sonner";
import type { WhatsappProvider } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { uploadToTarget } from "@/lib/upload";
import {
  OPT_OUT_LINE,
  SKIP_REASON_LABEL,
  formatDuration,
  pacingCheck,
} from "@clinica/core/lib/campaigns/shared";
import type { CampaignContact } from "@clinica/core/server/services/campaigns/audience";
import type { CampaignSettings } from "@clinica/core/server/services/campaigns/campaigns";
import type { CampaignPreview } from "@clinica/core/server/services/campaigns/manage";
import type { CampaignDraftValues } from "@clinica/core/lib/validations/campaigns";
import type { MessageTemplate } from "@clinica/core/lib/meta/whatsapp";
import {
  createCampaignAction,
  createCampaignMediaUpload,
  fetchCampaignTemplates,
  previewCampaignAction,
} from "@/server/actions/campaigns";
import AudiencePicker from "./audience-picker";
import { numberLabel } from "./number-label";

export interface FormNumber {
  id: string;
  provider: WhatsappProvider;
  phone: string | null;
  isPrimary: boolean;
  branchId: string | null;
  branchName: string | null;
  /** Evolution: linked right now; null for the official number. */
  connected: boolean | null;
}

const MAX_TEXTS = 3;

function Section({
  step,
  title,
  hint,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start gap-3">
        <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 font-sans text-xs font-semibold tabular-nums text-primary">
          {step}
        </span>
        <div>
          <h2 className="font-heading text-base font-semibold text-foreground">{title}</h2>
          {hint && <p className="mt-0.5 font-sans text-xs text-muted-foreground">{hint}</p>}
        </div>
      </div>
      {children}
    </Card>
  );
}

function NumField({
  label,
  value,
  onChange,
  suffix,
  min = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="font-sans text-xs text-muted-foreground">{label}</Label>
      <div className="relative">
        <Input
          type="number"
          inputMode="numeric"
          min={min}
          value={Number.isFinite(value) ? value : ""}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          className={cn("tabular-nums", suffix && "pe-14")}
          dir="ltr"
        />
        {suffix && (
          <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 font-sans text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

/** Balanced default: home branch's number → the number they last chatted on →
 *  the least loaded number. Staff overrides win. */
function assign(
  contacts: CampaignContact[],
  selected: Set<string>,
  numbers: FormNumber[],
  overrides: Map<string, string>
): Map<string, string> {
  const out = new Map<string, string>();
  if (numbers.length === 0) return out;
  const ids = new Set(numbers.map((n) => n.id));
  const load = new Map(numbers.map((n) => [n.id, 0]));
  const pending: CampaignContact[] = [];
  for (const c of contacts) {
    if (!selected.has(c.conversationId)) continue;
    const o = overrides.get(c.conversationId);
    let pick: string | undefined = o && ids.has(o) ? o : undefined;
    if (!pick && c.homeBranchId) {
      const branchNums = numbers.filter((n) => n.branchId === c.homeBranchId);
      pick = branchNums.find((n) => n.id === c.lastConfigId)?.id ?? branchNums[0]?.id;
    }
    if (!pick && c.lastConfigId && ids.has(c.lastConfigId)) pick = c.lastConfigId;
    if (!pick) {
      pending.push(c);
      continue;
    }
    out.set(c.conversationId, pick);
    load.set(pick, (load.get(pick) ?? 0) + 1);
  }
  for (const c of pending) {
    let best = numbers[0].id;
    for (const n of numbers) if ((load.get(n.id) ?? 0) < (load.get(best) ?? 0)) best = n.id;
    out.set(c.conversationId, best);
    load.set(best, (load.get(best) ?? 0) + 1);
  }
  return out;
}

function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function CampaignForm({
  numbers,
  contacts,
  branches,
  defaults,
  unitPrice,
  balance,
}: {
  numbers: FormNumber[];
  contacts: CampaignContact[];
  branches: { id: string; name: string }[];
  defaults: CampaignSettings;
  unitPrice: number;
  balance: number;
}) {
  const router = useRouter();
  const providers = useMemo(() => [...new Set(numbers.map((n) => n.provider))], [numbers]);
  const [provider, setProvider] = useState<WhatsappProvider | null>(
    providers.includes("EVOLUTION") ? "EVOLUTION" : (providers[0] ?? null)
  );
  const providerNumbers = useMemo(
    () => numbers.filter((n) => n.provider === provider),
    [numbers, provider]
  );
  const [numberIds, setNumberIds] = useState<string[]>(() =>
    numbers
      .filter((n) => n.provider === provider && n.connected !== false)
      .map((n) => n.id)
      .slice(0, 1)
  );
  const chosen = useMemo(
    () => providerNumbers.filter((n) => numberIds.includes(n.id)),
    [providerNumbers, numberIds]
  );

  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [overrides, setOverrides] = useState<Map<string, string>>(new Map());
  const [pasted, setPasted] = useState<Record<string, string>>({});
  const [texts, setTexts] = useState<string[]>([""]);
  const [media, setMedia] = useState<CampaignDraftValues["media"]>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [templates, setTemplates] = useState<MessageTemplate[] | null>(null);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<string>("");
  const [templateValues, setTemplateValues] = useState<string[]>([]);
  const template = templates?.find((t) => t.id === templateId) ?? null;

  const [s, setS] = useState<CampaignSettings>(defaults);
  const set = <K extends keyof CampaignSettings>(k: K, v: CampaignSettings[K]) =>
    setS((p) => ({ ...p, [k]: v }));
  const [scheduleLater, setScheduleLater] = useState(false);
  const [scheduledAt, setScheduledAt] = useState(() =>
    toLocalInput(new Date(Date.now() + 3600_000))
  );

  const [preview, setPreview] = useState<CampaignPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, startSubmit] = useTransition();

  // Official number: load its approved templates once.
  useEffect(() => {
    if (provider !== "META_CLOUD" || templates) return;
    fetchCampaignTemplates().then((r) => {
      if (r.ok) setTemplates(r.data);
      else setTemplatesError(r.error);
    });
  }, [provider, templates]);

  const assignment = useMemo(
    () => assign(contacts, selected, chosen, overrides),
    [contacts, selected, chosen, overrides]
  );

  const draft: CampaignDraftValues | null = provider
    ? {
        name,
        provider,
        lists: chosen.map((n) => ({
          whatsappConfigId: n.id,
          conversationIds: [...assignment].filter(([, cfg]) => cfg === n.id).map(([id]) => id),
          pastedText: pasted[n.id] ?? "",
        })),
        texts,
        media,
        template:
          provider === "META_CLOUD" && template
            ? {
                name: template.name,
                language: template.language,
                category: template.category,
                body: template.bodyText,
                values: templateValues,
              }
            : null,
        ...s,
        scheduledAt: scheduleLater && scheduledAt ? new Date(scheduledAt).toISOString() : null,
      }
    : null;

  // The audience / settings part of the draft decides the preview.
  const previewKey = draft
    ? JSON.stringify([
        draft.provider,
        draft.lists,
        s.includeOptedOut,
        s.cooldownDays,
        s.gapMinSec,
        s.gapMaxSec,
        s.dailyCap,
        s.hoursEnabled,
        s.hoursStart,
        s.hoursEnd,
        draft.template?.category,
      ])
    : "";
  const draftRef = useRef(draft);
  draftRef.current = draft;
  useEffect(() => {
    const d = draftRef.current;
    if (!d || d.lists.every((l) => l.conversationIds.length === 0 && !l.pastedText.trim())) {
      setPreview(null);
      return;
    }
    const t = setTimeout(async () => {
      setPreviewing(true);
      const r = await previewCampaignAction(d);
      setPreviewing(false);
      if (r.ok) setPreview(r.data);
      else toast.error(r.error);
    }, 900);
    return () => clearTimeout(t);
  }, [previewKey]);

  const pace = pacingCheck({
    gapMinSec: s.gapMinSec || 0,
    gapMaxSec: s.gapMaxSec || 0,
    dailyCap: s.dailyCap || 0,
    hoursEnabled: s.hoursEnabled,
    hoursStart: s.hoursStart,
    hoursEnd: s.hoursEnd,
  });

  const switchProvider = (p: WhatsappProvider) => {
    setProvider(p);
    setNumberIds(
      numbers
        .filter((n) => n.provider === p && n.connected !== false)
        .map((n) => n.id)
        .slice(0, 1)
    );
    setOverrides(new Map());
    setPreview(null);
  };

  const onFile = async (file: File) => {
    setUploading(true);
    try {
      const up = await createCampaignMediaUpload(file.type, file.size);
      if (!up.ok) {
        toast.error(up.error);
        return;
      }
      if (!(await uploadToTarget(up.data, file))) {
        toast.error("تعذّر رفع الملف");
        return;
      }
      const kind = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("video/")
          ? "video"
          : "document";
      setMedia({ path: up.data.path, kind, mime: file.type, name: file.name });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submit = () => {
    if (!draft) return;
    setErrors([]);
    startSubmit(async () => {
      const r = await createCampaignAction(draft);
      if (!r.ok) {
        // One problem per line.
        const problems = r.error.split("\n");
        setErrors(problems);
        toast.error(problems[0]);
        return;
      }
      toast.success(scheduleLater ? "تمت جدولة الحملة" : "بدأ إرسال الحملة");
      router.push(`/admin/campaigns/${r.data.campaignId}`);
    });
  };

  if (!provider) {
    return (
      <Card className="p-10 text-center font-sans">
        <p className="text-foreground">لا يوجد رقم واتساب متصل بالعيادة</p>
        <p className="mt-1 text-sm text-muted-foreground">
          اربط رقماً من صفحة اتصال واتساب ثم عد لإنشاء الحملة.
        </p>
      </Card>
    );
  }

  const assignedCount = (id: string) => [...assignment.values()].filter((v) => v === id).length;
  const cost = preview?.cost;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-5">
        {/* 1. Numbers */}
        <Section
          step={1}
          title="أرقام الإرسال"
          hint="كل رقم يرسل لقائمته فقط، وعلى مهل — أكثر من رقم = إرسال أسرع دون ضغط على رقم واحد"
        >
          <div className="mb-4 space-y-1.5">
            <Label className="font-sans text-xs text-muted-foreground">اسم الحملة</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: عرض تنظيف الأسنان — يناير"
            />
          </div>
          {providers.length > 1 && (
            <div className="mb-4 inline-flex rounded-xl bg-muted p-1 font-sans text-xs">
              {providers.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchProvider(p)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 font-medium transition-colors",
                    provider === p
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {p === "META_CLOUD" ? "الرقم الرسمي (Meta)" : "واتساب ويب"}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {providerNumbers.map((n) => {
              const on = numberIds.includes(n.id);
              return (
                <label
                  key={n.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border p-3 font-sans transition-colors",
                    on ? "border-primary/40 bg-primary/[0.04]" : "border-border hover:bg-muted/40"
                  )}
                >
                  <Checkbox
                    checked={on}
                    onCheckedChange={(v) =>
                      setNumberIds((ids) =>
                        v === true ? [...ids, n.id] : ids.filter((x) => x !== n.id)
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground" dir="ltr">
                      {n.phone ? `+${n.phone}` : "رقم غير معروف"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {n.branchName
                        ? `فرع ${n.branchName}`
                        : n.isPrimary
                          ? "الرقم الرئيسي"
                          : "على مستوى العيادة"}
                    </p>
                  </div>
                  {n.connected === true && (
                    <Wifi className="h-4 w-4 text-emerald-600" aria-label="متصل" />
                  )}
                  {n.connected === false && (
                    <WifiOff className="h-4 w-4 text-amber-600" aria-label="غير متصل" />
                  )}
                  {on && (
                    <span className="rounded-full bg-background px-2 py-0.5 text-xs tabular-nums text-muted-foreground">
                      {assignedCount(n.id)}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
          {chosen.some((n) => n.connected === false) && (
            <p className="mt-3 flex items-center gap-1.5 font-sans text-xs text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              رقم غير متصل الآن — سيتوقف عند أول إرسال حتى يُعاد ربطه.
            </p>
          )}
        </Section>

        {/* 2. Audience */}
        <Section
          step={2}
          title="المستلمون"
          hint="حدد من جهات الاتصال، والنظام يوزعهم على الأرقام: رقم فرعهم، ثم الرقم الذي تحدثوا معه، ثم الأقل حملاً. يمكنك تغيير رقم أي شخص، أو كل المحددين مرة واحدة."
        >
          {chosen.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground">
              اختر رقماً واحداً على الأقل أولاً.
            </p>
          ) : (
            <>
              <AudiencePicker
                contacts={contacts}
                branches={branches}
                numbers={chosen}
                selected={selected}
                onSelectedChange={setSelected}
                assignment={assignment}
                onOverride={(id, cfg) => setOverrides((m) => new Map(m).set(id, cfg))}
                onOverrideMany={(ids, cfg) =>
                  setOverrides((m) => {
                    const next = new Map(m);
                    for (const id of ids) {
                      if (cfg) next.set(id, cfg);
                      else next.delete(id);
                    }
                    return next;
                  })
                }
              />
              <div className="mt-5 space-y-3">
                <p className="font-sans text-sm font-medium text-foreground">أرقام ملصقة</p>
                <div className={cn("grid gap-3", chosen.length > 1 && "sm:grid-cols-2")}>
                  {chosen.map((n) => (
                    <div key={n.id} className="space-y-1.5">
                      {chosen.length > 1 && (
                        <Label className="font-sans text-xs text-muted-foreground">
                          يُرسل من {numberLabel(n)}
                        </Label>
                      )}
                      <Textarea
                        rows={3}
                        dir="ltr"
                        value={pasted[n.id] ?? ""}
                        onChange={(e) => setPasted((p) => ({ ...p, [n.id]: e.target.value }))}
                        placeholder={"201001234567\n966501234567"}
                        className="font-mono text-xs"
                      />
                    </div>
                  ))}
                </div>
                <p className="font-sans text-xs text-muted-foreground">
                  رقم في كل سطر، بكود الدولة. الأرقام المصرية التي تبدأ بـ 01 تُقبل كما هي.
                </p>
              </div>
            </>
          )}
        </Section>

        {/* 3. Content */}
        <Section
          step={3}
          title="الرسالة"
          hint={
            provider === "META_CLOUD"
              ? "من راسلك خلال 24 ساعة يستلم النص (أرخص)، والباقي يستلم القالب المعتمد"
              : "حتى 3 صيغ للرسالة — كل مستلم يأخذ صيغة منها، فلا تتكرر الرسالة نفسها حرفياً"
          }
        >
          <div className="space-y-3">
            {texts.map((t, i) => (
              <div key={i} className="relative">
                {texts.length > 1 && (
                  <div className="mb-1 flex items-center justify-between font-sans text-xs text-muted-foreground">
                    <span>الصيغة {i + 1}</span>
                    <button
                      type="button"
                      className="rounded p-1 hover:bg-muted hover:text-foreground"
                      onClick={() => setTexts((ts) => ts.filter((_, j) => j !== i))}
                      aria-label="حذف الصيغة"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <Textarea
                  rows={5}
                  value={t}
                  onChange={(e) =>
                    setTexts((ts) => ts.map((x, j) => (j === i ? e.target.value : x)))
                  }
                  placeholder="اكتب رسالتك..."
                />
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2">
              {texts.length < MAX_TEXTS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setTexts((ts) => [...ts, ""])}
                >
                  <Plus className="h-4 w-4" />
                  صيغة أخرى
                </Button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*,application/pdf"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
              />
              {media ? (
                <span className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 font-sans text-xs text-foreground">
                  <Paperclip className="h-3.5 w-3.5" />
                  <span className="max-w-48 truncate">{media.name}</span>
                  <button type="button" onClick={() => setMedia(null)} aria-label="إزالة المرفق">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  <Paperclip className="h-4 w-4" />
                  {uploading ? "جارٍ الرفع..." : "مرفق (صورة / فيديو / PDF)"}
                </Button>
              )}
            </div>
            <label className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2.5 font-sans text-sm">
              <span>
                إضافة سطر الإيقاف في آخر الرسالة
                <span className="ms-2 text-xs text-muted-foreground">«{OPT_OUT_LINE}»</span>
              </span>
              <Switch
                checked={s.appendOptOutLine}
                onCheckedChange={(v) => set("appendOptOutLine", v)}
              />
            </label>

            {provider === "META_CLOUD" && (
              <div className="space-y-3 rounded-lg border border-border p-4">
                <p className="font-sans text-sm font-medium text-foreground">
                  القالب (لمن هم خارج نافذة 24 ساعة)
                </p>
                {templatesError && (
                  <p className="font-sans text-xs text-destructive">{templatesError}</p>
                )}
                {!templates && !templatesError && (
                  <p className="font-sans text-xs text-muted-foreground">جارٍ جلب القوالب...</p>
                )}
                {templates && templates.length === 0 && (
                  <p className="font-sans text-xs text-muted-foreground">
                    لا توجد قوالب نصية معتمدة — أنشئها من منصة Meta.
                  </p>
                )}
                {templates && templates.length > 0 && (
                  <Select
                    value={templateId}
                    onValueChange={(v) => {
                      setTemplateId(v);
                      const t = templates.find((x) => x.id === v);
                      setTemplateValues(Array.from({ length: t?.variableCount ?? 0 }, () => ""));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="اختر قالباً معتمداً" />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} · {t.language} · {t.category === "MARKETING" ? "تسويقي" : "خدمي"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                {template && (
                  <>
                    <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 font-sans text-sm text-foreground">
                      {template.bodyText}
                    </p>
                    {templateValues.map((v, i) => (
                      <div key={i} className="space-y-1">
                        <Label className="font-sans text-xs text-muted-foreground">{`قيمة {{${i + 1}}}`}</Label>
                        <Input
                          value={v}
                          onChange={(e) =>
                            setTemplateValues((vs) =>
                              vs.map((x, j) => (j === i ? e.target.value : x))
                            )
                          }
                        />
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </Section>

        {/* 4. Limits */}
        <Section
          step={4}
          title="حدود الإرسال"
          hint="تُملأ من آخر حملة. الفواصل العشوائية وساعات العمل تحمي الأرقام من الحظر."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <NumField
              label="أقل فاصل بين رسالتين"
              suffix="ثانية"
              value={s.gapMinSec}
              onChange={(v) => set("gapMinSec", v)}
              min={5}
            />
            <NumField
              label="أقصى فاصل"
              suffix="ثانية"
              value={s.gapMaxSec}
              onChange={(v) => set("gapMaxSec", v)}
              min={5}
            />
            <NumField
              label="حد يومي لكل رقم"
              suffix="رسالة"
              value={s.dailyCap}
              onChange={(v) => set("dailyCap", v)}
              min={1}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-4">
            <label className="flex items-center gap-2 pb-2 font-sans text-sm">
              <Switch checked={s.hoursEnabled} onCheckedChange={(v) => set("hoursEnabled", v)} />
              ساعات إرسال محددة
            </label>
            {s.hoursEnabled && (
              <>
                <div className="space-y-1.5">
                  <Label className="font-sans text-xs text-muted-foreground">من</Label>
                  <Input
                    type="time"
                    value={s.hoursStart}
                    onChange={(e) => set("hoursStart", e.target.value)}
                    className="w-32"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="font-sans text-xs text-muted-foreground">إلى</Label>
                  <Input
                    type="time"
                    value={s.hoursEnd}
                    onChange={(e) => set("hoursEnd", e.target.value)}
                    className="w-32"
                    dir="ltr"
                  />
                </div>
              </>
            )}
          </div>
          <p
            className={cn(
              "mt-3 font-sans text-xs",
              pace.capReachable ? "text-muted-foreground" : "text-amber-700"
            )}
          >
            {pace.capReachable
              ? `الحد اليومي يستغرق حوالي ${formatDuration(pace.capSeconds)} لكل رقم`
              : `بهذا الفاصل وساعات الإرسال يمكن إرسال ${pace.maxPerDay} رسالة يومياً فقط لكل رقم — قلل الحد اليومي أو الفاصل`}
          </p>
          <div className="mt-5 grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
            <NumField
              label="لا ترسل لمن استلم حملة خلال"
              suffix="يوم"
              value={s.cooldownDays}
              onChange={(v) => set("cooldownDays", v)}
            />
            <NumField
              label="احتساب الحجز للحملة خلال"
              suffix="يوم"
              value={s.attributionDays}
              onChange={(v) => set("attributionDays", v)}
              min={1}
            />
          </div>
          <label className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2.5 font-sans text-sm">
            <span>
              الإرسال أيضاً لمن طلب الإيقاف
              <span className="block text-xs text-muted-foreground">
                غير مستحسن — يزيد البلاغات وخطر الحظر
              </span>
            </span>
            <Switch
              checked={s.includeOptedOut}
              onCheckedChange={(v) => set("includeOptedOut", v)}
            />
          </label>
        </Section>
      </div>

      {/* Summary — the receipt */}
      <div className="lg:sticky lg:top-4 lg:self-start">
        <Card className="space-y-4 p-5 font-sans">
          <div>
            <p className="text-xs text-muted-foreground">سيستلم الرسالة</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-foreground">
              {cost ? cost.sendable : "—"}
            </p>
            {previewing && <p className="mt-1 text-xs text-muted-foreground">جارٍ الحساب...</p>}
          </div>

          {preview && cost && (
            <>
              {cost.skipped > 0 && (
                <div className="space-y-1 text-xs">
                  <p className="text-muted-foreground">
                    مستبعدون تلقائياً:{" "}
                    <span className="tabular-nums text-foreground">{cost.skipped}</span>
                  </p>
                  {Object.entries(preview.skippedByReason).map(([k, v]) => (
                    <p key={k} className="flex justify-between text-muted-foreground">
                      <span>{SKIP_REASON_LABEL[k as keyof typeof SKIP_REASON_LABEL] ?? k}</span>
                      <span className="tabular-nums">{v}</span>
                    </p>
                  ))}
                </div>
              )}
              {preview.duplicatesMerged > 0 && (
                <p className="text-xs text-muted-foreground">
                  {preview.duplicatesMerged} رقم مكرر بين القوائم أُرسل من رقم واحد فقط
                </p>
              )}
              {preview.invalidPasted.length > 0 && (
                <p className="text-xs text-amber-700">
                  {preview.invalidPasted.length} رقم ملصق غير صالح:{" "}
                  <span dir="ltr">{preview.invalidPasted.slice(0, 3).join("، ")}</span>
                </p>
              )}

              <div className="space-y-1.5 border-t border-border pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">التكلفة بالوحدات</span>
                  <span className="font-medium tabular-nums">{cost.units}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{cost.unitPrice} وحدة لكل رسالة · رصيدك</span>
                  <span className={cn("tabular-nums", !cost.enoughUnits && "text-destructive")}>
                    {cost.balance}
                  </span>
                </div>
                {provider === "META_CLOUD" && (
                  <div className="space-y-1 pt-1 text-xs text-muted-foreground">
                    <p className="flex justify-between">
                      <span>نص (داخل 24 ساعة)</span>
                      <span className="tabular-nums">{cost.freeFormCount}</span>
                    </p>
                    <p className="flex justify-between">
                      <span>قالب (تحاسب عليه Meta)</span>
                      <span className="tabular-nums">{cost.templateCount}</span>
                    </p>
                    {cost.metaCost && (
                      <p className="flex justify-between text-foreground">
                        <span>تكلفة Meta التقديرية</span>
                        <span className="tabular-nums" dir="ltr">
                          {cost.metaCost.amount} {cost.metaCost.currency}
                        </span>
                      </p>
                    )}
                    {cost.metaCost && cost.metaCost.unknownCount > 0 && (
                      <p>{cost.metaCost.unknownCount} رقم بدون سعر معروف لدولته</p>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 border-t border-border pt-3 text-xs">
                {preview.perNumber.map((p) => {
                  const n = chosen.find((x) => x.id === p.whatsappConfigId);
                  return (
                    <div
                      key={p.whatsappConfigId}
                      className="flex justify-between gap-2 text-muted-foreground"
                    >
                      <span className="truncate" dir="ltr">
                        {n?.phone ? `+${n.phone}` : "—"}
                      </span>
                      <span className="tabular-nums">
                        {p.sendable} · {formatDuration(p.etaSeconds)}
                      </span>
                    </div>
                  );
                })}
              </div>
              {!cost.enoughUnits && (
                <p className="rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">
                  الرصيد لا يكفي لهذه الحملة. اطلب شحن الوحدات أو قلل عدد المستلمين.
                </p>
              )}
            </>
          )}

          <div className="space-y-2 border-t border-border pt-3">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={scheduleLater}
                onCheckedChange={(v) => setScheduleLater(v === true)}
              />
              جدولة لوقت لاحق
            </label>
            {scheduleLater && (
              <Input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                dir="ltr"
              />
            )}
          </div>

          {errors.length > 0 && (
            <ul className="space-y-1 rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}

          <Button
            className="w-full"
            onClick={submit}
            disabled={submitting || uploading || !cost || cost.sendable === 0 || !cost.enoughUnits}
          >
            <Send className="h-4 w-4 rtl:-scale-x-100" />
            {submitting ? "جارٍ الإنشاء..." : scheduleLater ? "جدولة الحملة" : "ابدأ الإرسال"}
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            أنت مسؤول عن محتوى الحملة وموافقة المستلمين على استلامها.
          </p>
        </Card>
        <p className="mt-2 px-1 font-sans text-[11px] text-muted-foreground">
          سعر رسالة الحملة {unitPrice} وحدة · الرصيد الحالي {balance}
        </p>
      </div>
    </div>
  );
}
