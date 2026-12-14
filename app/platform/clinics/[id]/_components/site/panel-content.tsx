"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { LText, Locale } from "@/lib/site/schema";
import {
  deleteFaqAction,
  deleteTestimonialAction,
  saveFaqAction,
  saveTestimonialAction,
  setDoctorPhotoAction,
  setServiceImageAction,
} from "@/server/actions/site";
import type { FaqItem, PictureItem, TestimonialItem } from "@/server/services/site-content";
import { Field, ImageUpload, LTextInput } from "./fields";

// What the website shows that the clinic's own records do not hold: questions
// and answers, patient reviews, and the pictures of doctors and services.

export interface SiteContent {
  faqs: FaqItem[];
  testimonials: TestimonialItem[];
  doctors: PictureItem[];
  services: PictureItem[];
}

type View = "faqs" | "testimonials" | "doctors" | "services";

const first = (text: LText) => text.ar?.trim() || text.en?.trim() || "";

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-border p-4 text-center font-sans text-xs leading-relaxed text-muted-foreground">
      {children}
    </p>
  );
}

function Row({
  title,
  note,
  muted,
  onEdit,
  onDelete,
}: {
  title: string;
  note?: string;
  muted?: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center gap-1 rounded-xl border border-border p-1.5 ps-3">
      <div className={cn("min-w-0 flex-1", muted && "opacity-50")}>
        <p className="truncate font-sans text-[13px] font-medium text-foreground">{title}</p>
        {note && <p className="truncate font-sans text-[11px] text-muted-foreground">{note}</p>}
      </div>
      <Button type="button" variant="ghost" size="icon-sm" aria-label="تعديل" onClick={onEdit}>
        <Pencil />
      </Button>
      <Button
        type="button"
        variant="ghost-destructive"
        size="icon-sm"
        aria-label="حذف"
        onClick={onDelete}
      >
        <Trash2 />
      </Button>
    </li>
  );
}

function FormShell({
  saving,
  onSave,
  onCancel,
  active,
  onActive,
  children,
}: {
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  active: boolean;
  onActive: (next: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-foreground/25 p-3">
      {children}
      <label className="flex items-center justify-between gap-3">
        <span className="font-sans text-xs font-medium text-foreground">يظهر في الموقع</span>
        <Switch checked={active} onCheckedChange={onActive} />
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          إلغاء
        </Button>
        <Button type="button" size="sm" loading={saving} onClick={onSave}>
          حفظ
        </Button>
      </div>
    </div>
  );
}

type FaqDraft = { id?: string; question: LText; answer: LText; isActive: boolean };

function Faqs({
  clinicId,
  locales,
  items,
  onItems,
}: {
  clinicId: string;
  locales: Locale[];
  items: FaqItem[];
  onItems: (items: FaqItem[]) => void;
}) {
  const confirm = useConfirm();
  const [draft, setDraft] = useState<FaqDraft | null>(null);
  const [saving, start] = useTransition();

  const save = () =>
    start(async () => {
      if (!draft) return;
      const res = await saveFaqAction({ clinicId, faq: draft });
      if (!res.ok) return void toast.error(res.error);
      onItems(res.data);
      setDraft(null);
    });

  async function remove(item: FaqItem) {
    if (!(await confirm({ description: <>حذف السؤال «{first(item.question)}»؟</> }))) return;
    const res = await deleteFaqAction({ clinicId, id: item.id });
    if (res.ok) onItems(res.data);
    else toast.error(res.error);
  }

  const form = draft && (
    <FormShell
      saving={saving}
      onSave={save}
      onCancel={() => setDraft(null)}
      active={draft.isActive}
      onActive={(isActive) => setDraft({ ...draft, isActive })}
    >
      <Field label="السؤال">
        <LTextInput
          value={draft.question}
          onChange={(question) => setDraft({ ...draft, question })}
          locales={locales}
        />
      </Field>
      <Field label="الإجابة">
        <LTextInput
          value={draft.answer}
          onChange={(answer) => setDraft({ ...draft, answer })}
          locales={locales}
          long
        />
      </Field>
    </FormShell>
  );

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 && !draft && (
        <Empty>لا توجد أسئلة بعد. أضف الأسئلة التي تتكرر من المرضى لتظهر في قسم الأسئلة.</Empty>
      )}
      <ul className="flex flex-col gap-1.5">
        {items.map((item) =>
          draft?.id === item.id ? (
            <li key={item.id}>{form}</li>
          ) : (
            <Row
              key={item.id}
              title={first(item.question)}
              note={first(item.answer)}
              muted={!item.isActive}
              onEdit={() => setDraft(item)}
              onDelete={() => remove(item)}
            />
          )
        )}
      </ul>
      {draft && !draft.id && form}
      {!draft && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setDraft({ question: {}, answer: {}, isActive: true })}
        >
          <Plus />
          إضافة سؤال
        </Button>
      )}
    </div>
  );
}

type TestimonialDraft = {
  id?: string;
  authorName: string;
  authorNote: LText;
  quote: LText;
  isActive: boolean;
};

function Testimonials({
  clinicId,
  locales,
  items,
  onItems,
}: {
  clinicId: string;
  locales: Locale[];
  items: TestimonialItem[];
  onItems: (items: TestimonialItem[]) => void;
}) {
  const confirm = useConfirm();
  const [draft, setDraft] = useState<TestimonialDraft | null>(null);
  const [saving, start] = useTransition();

  const save = () =>
    start(async () => {
      if (!draft) return;
      const res = await saveTestimonialAction({ clinicId, testimonial: draft });
      if (!res.ok) return void toast.error(res.error);
      onItems(res.data);
      setDraft(null);
    });

  async function remove(item: TestimonialItem) {
    if (!(await confirm({ description: <>حذف رأي «{item.authorName}»؟</> }))) return;
    const res = await deleteTestimonialAction({ clinicId, id: item.id });
    if (res.ok) onItems(res.data);
    else toast.error(res.error);
  }

  const form = draft && (
    <FormShell
      saving={saving}
      onSave={save}
      onCancel={() => setDraft(null)}
      active={draft.isActive}
      onActive={(isActive) => setDraft({ ...draft, isActive })}
    >
      <Field label="الاسم">
        <Input
          value={draft.authorName}
          onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
          className="h-9 text-[13px]"
        />
      </Field>
      <Field label="تعريف قصير" hint="اختياري، مثل: مريضة ليزر">
        <LTextInput
          value={draft.authorNote}
          onChange={(authorNote) => setDraft({ ...draft, authorNote })}
          locales={locales}
        />
      </Field>
      <Field label="الرأي">
        <LTextInput
          value={draft.quote}
          onChange={(quote) => setDraft({ ...draft, quote })}
          locales={locales}
          long
        />
      </Field>
    </FormShell>
  );

  return (
    <div className="flex flex-col gap-2">
      {items.length === 0 && !draft && (
        <Empty>لا توجد آراء بعد. اكتب آراء حقيقية وافق أصحابها على نشرها.</Empty>
      )}
      <ul className="flex flex-col gap-1.5">
        {items.map((item) =>
          draft?.id === item.id ? (
            <li key={item.id}>{form}</li>
          ) : (
            <Row
              key={item.id}
              title={item.authorName}
              note={first(item.quote)}
              muted={!item.isActive}
              onEdit={() => setDraft(item)}
              onDelete={() => remove(item)}
            />
          )
        )}
      </ul>
      {draft && !draft.id && form}
      {!draft && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => setDraft({ authorName: "", authorNote: {}, quote: {}, isActive: true })}
        >
          <Plus />
          إضافة رأي
        </Button>
      )}
    </div>
  );
}

function Pictures({
  clinicId,
  items,
  empty,
  shape,
  save,
}: {
  clinicId: string;
  items: PictureItem[];
  empty: string;
  shape: "wide" | "square";
  save: (id: string, url: string | null) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  if (items.length === 0) return <Empty>{empty}</Empty>;
  const q = query.trim().toLowerCase();
  const shown = q ? items.filter((i) => `${i.name} ${i.note}`.toLowerCase().includes(q)) : items;
  return (
    <div className="flex flex-col gap-2">
      {items.length > 8 && (
        <Input
          value={query}
          placeholder="بحث بالاسم"
          onChange={(e) => setQuery(e.target.value)}
          className="h-9 text-[13px]"
        />
      )}
      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {shown.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 p-2.5">
            <div className="min-w-0">
              <p className="truncate font-sans text-[13px] font-medium text-foreground">
                {item.name}
              </p>
              {item.note && (
                <p className="truncate font-sans text-[11px] text-muted-foreground">{item.note}</p>
              )}
            </div>
            <ImageUpload
              clinicId={clinicId}
              url={item.imageUrl}
              shape={shape}
              onChange={(image) => void save(item.id, image?.url ?? null)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

const VIEWS: { key: View; label: string }[] = [
  { key: "faqs", label: "الأسئلة" },
  { key: "testimonials", label: "الآراء" },
  { key: "doctors", label: "صور الأطباء" },
  { key: "services", label: "صور الخدمات" },
];

export function ContentPanel({
  clinicId,
  locales,
  content,
  onContent,
}: {
  clinicId: string;
  locales: Locale[];
  content: SiteContent;
  /** Called after every saved change, so the preview reloads. */
  onContent: (content: SiteContent) => void;
}) {
  const [view, setView] = useState<View>("faqs");
  const count: Record<View, number> = {
    faqs: content.faqs.length,
    testimonials: content.testimonials.length,
    doctors: content.doctors.filter((d) => d.imageUrl).length,
    services: content.services.filter((s) => s.imageUrl).length,
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="نوع المحتوى" className="flex flex-wrap gap-1.5">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={view === v.key}
            onClick={() => setView(v.key)}
            className={cn(
              "rounded-lg border px-2.5 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
              view === v.key
                ? "border-primary bg-primary/5 text-foreground"
                : "border-border text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {v.label}
            <span className="ms-1.5 tabular-nums opacity-60">{count[v.key]}</span>
          </button>
        ))}
      </div>

      {view === "faqs" && (
        <Faqs
          clinicId={clinicId}
          locales={locales}
          items={content.faqs}
          onItems={(faqs) => onContent({ ...content, faqs })}
        />
      )}
      {view === "testimonials" && (
        <Testimonials
          clinicId={clinicId}
          locales={locales}
          items={content.testimonials}
          onItems={(testimonials) => onContent({ ...content, testimonials })}
        />
      )}
      {view === "doctors" && (
        <Pictures
          clinicId={clinicId}
          items={content.doctors}
          shape="square"
          empty="لا يوجد أطباء مفعّلون في هذه العيادة."
          save={async (doctorId, url) => {
            const res = await setDoctorPhotoAction({ clinicId, doctorId, url });
            if (res.ok) onContent({ ...content, doctors: res.data });
            else toast.error(res.error);
          }}
        />
      )}
      {view === "services" && (
        <Pictures
          clinicId={clinicId}
          items={content.services}
          shape="wide"
          empty="لا توجد خدمات مفعّلة في هذه العيادة."
          save={async (serviceId, url) => {
            const res = await setServiceImageAction({ clinicId, serviceId, url });
            if (res.ok) onContent({ ...content, services: res.data });
            else toast.error(res.error);
          }}
        />
      )}
    </div>
  );
}
