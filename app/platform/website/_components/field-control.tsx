"use client";

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import type { Field, FieldValue, LinkItem } from "@/lib/website/fields";
import type { Background, L10n } from "@/lib/website/types";
import { BackgroundControl } from "./background-control";
import { ColorInput } from "./color-input";
import { NumberControl } from "./number-control";
import { useStudio } from "./studio-provider";

interface Props {
  field: Field;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
  /** Present only when the value differs from the component's default. */
  onReset?: () => void;
}

/** One option: label, its control, and a way back to the default. */
export function FieldControl({ field, value, onChange, onReset }: Props) {
  const id = useId();
  const { locale, theme } = useStudio();
  const localized = field.type === "text" || field.type === "links";
  const inline = field.type === "boolean";

  const label = (
    <div className="flex min-h-7 flex-1 items-center gap-2">
      <label htmlFor={id} className="font-sans text-sm font-medium text-foreground">
        {field.label}
        {localized && (
          <span className="ms-1.5 text-xs font-normal text-muted-foreground">
            {locale === "ar" ? "بالعربية" : "بالإنجليزية"}
          </span>
        )}
      </label>
      {onReset && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onReset}
          aria-label={`إرجاع «${field.label}» للقيمة الأصلية`}
          className={inline ? undefined : "ms-auto"}
        >
          <RotateCcw />
        </Button>
      )}
    </div>
  );

  let control: ReactNode;
  switch (field.type) {
    case "text": {
      const text = value as L10n;
      const Control = field.multiline ? Textarea : Input;
      control = (
        <Control
          id={id}
          dir={locale === "ar" ? "rtl" : "ltr"}
          value={text[locale]}
          onChange={(e) => onChange({ ...text, [locale]: e.target.value })}
        />
      );
      break;
    }
    case "boolean":
      control = <Switch id={id} checked={value as boolean} onCheckedChange={onChange} />;
      break;
    case "select":
      control = (
        <Select dir="rtl" value={value as string} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    case "number":
      control = (
        <NumberControl
          id={id}
          label={field.label}
          value={value as number}
          onChange={onChange}
          min={field.min}
          max={field.max}
          step={field.step}
          unit={field.unit}
        />
      );
      break;
    case "color":
      control = value ? (
        <ColorInput id={id} value={value as string} onChange={onChange} />
      ) : (
        <Button
          id={id}
          variant="outline"
          className="w-full"
          onClick={() => onChange(theme.palette.primary)}
        >
          يتبع لوحة الألوان. اختر لونًا محددًا
        </Button>
      );
      break;
    case "background":
      control = <BackgroundControl id={id} value={value as Background} onChange={onChange} />;
      break;
    case "links":
      control = <LinksControl value={value as LinkItem[]} max={field.max} onChange={onChange} />;
  }

  return (
    <div>
      {inline ? (
        <div className="flex min-h-9 items-center justify-between gap-3">
          {label}
          {control}
        </div>
      ) : (
        <div className="space-y-1.5">
          {label}
          {control}
        </div>
      )}
      {field.description && (
        <p className="mt-1.5 font-sans text-xs leading-relaxed text-muted-foreground">
          {field.description}
        </p>
      )}
    </div>
  );
}

function LinksControl({
  value,
  max,
  onChange,
}: {
  value: LinkItem[];
  max: number;
  onChange: (value: LinkItem[]) => void;
}) {
  const { locale } = useStudio();
  const update = (i: number, next: LinkItem) => onChange(value.map((l, n) => (n === i ? next : l)));
  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };

  return (
    <div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {value.map((link, i) => {
          const name = link.label[locale] || `رابط ${i + 1}`;
          return (
            <li key={i} className="space-y-1.5 p-2">
              <div className="flex items-center gap-1">
                <Input
                  aria-label={`اسم الرابط ${i + 1}`}
                  dir={locale === "ar" ? "rtl" : "ltr"}
                  value={link.label[locale]}
                  onChange={(e) =>
                    update(i, { ...link, label: { ...link.label, [locale]: e.target.value } })
                  }
                  className="h-9"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={i === 0}
                  aria-label={`تقديم ${name}`}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={i === value.length - 1}
                  aria-label={`تأخير ${name}`}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown />
                </Button>
                <Button
                  variant="ghost-destructive"
                  size="icon-sm"
                  aria-label={`حذف ${name}`}
                  onClick={() => onChange(value.filter((_, n) => n !== i))}
                >
                  <Trash2 />
                </Button>
              </div>
              <Input
                aria-label={`وجهة الرابط ${i + 1}`}
                dir="ltr"
                value={link.href}
                onChange={(e) => update(i, { ...link, href: e.target.value })}
                className="h-8 text-xs text-muted-foreground"
              />
            </li>
          );
        })}
        {!value.length && (
          <li className="p-4 text-center font-sans text-sm text-muted-foreground">
            لا توجد روابط. أضف أول رابط.
          </li>
        )}
      </ul>
      <Button
        variant="outline"
        size="sm"
        className="mt-2 w-full"
        disabled={value.length >= max}
        onClick={() =>
          onChange([...value, { label: { ar: "رابط جديد", en: "New link" }, href: "#" }])
        }
      >
        <Plus />
        {value.length >= max ? `الحد الأقصى ${max} روابط` : "إضافة رابط"}
      </Button>
    </div>
  );
}
