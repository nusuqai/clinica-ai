"use client";

import { Plus, RotateCcw } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
import type {
  ActionItem,
  Block,
  DiagramPoint,
  Field,
  FieldValue,
  LinkItem,
  MediaItem,
  QuizQuestion,
} from "@/lib/website/fields";
import type { Background, L10n } from "@/lib/website/types";
import { BackgroundControl } from "./background-control";
import type { Channel } from "@/lib/website/channels";
import { ChannelsControl } from "./channels-control";
import { ColorInput } from "./color-input";
import { ImageViewControl } from "./image-view-control";
import { LinkControl } from "./link-control";
import {
  ActionsControl,
  ItemsControl,
  PartsControl,
  RecordControl,
  RecordsControl,
} from "./list-controls";
import { MediaControl } from "./media-control";
import { NumberControl } from "./number-control";
import { RowActions } from "./row-actions";
import { DragHandle, SortableItem, SortableList, moved } from "./sortable";
import { BlocksControl, PointsControl, QuizControl } from "./special-controls";
import { useStudio } from "./studio-provider";

interface Props {
  field: Field;
  value: FieldValue;
  onChange: (value: FieldValue) => void;
  /** Present only when the value differs from the component's default. */
  onReset?: () => void;
  /** The other options of the same section, for a control that shows one of them. */
  values?: Record<string, unknown>;
}

/** One option: label, its control, and a way back to the default. */
export function FieldControl({ field, value, onChange, onReset, values }: Props) {
  const id = useId();
  const { locale, schemePalette } = useStudio();
  const localized = [
    "text",
    "links",
    "items",
    "actions",
    "quiz",
    "points",
    "blocks",
    "channels",
  ].includes(field.type);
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
          onClick={() => onChange(schemePalette.primary)}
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
      break;
    case "items":
      control = (
        <ItemsControl
          value={value as MediaItem[]}
          max={field.max}
          itemFields={field.itemFields}
          onChange={onChange}
        />
      );
      break;
    case "image":
    case "video":
      control = (
        <MediaControl
          id={id}
          kind={field.type}
          label={field.label}
          value={value as string | null}
          onChange={onChange}
        />
      );
      break;
    case "imageView":
      control = (
        <ImageViewControl
          id={id}
          label={field.label}
          value={value}
          sizing={field.sizing}
          image={field.image ? ((values?.[field.image] as string | null) ?? null) : null}
          onChange={onChange}
        />
      );
      break;
    case "link":
      control = (
        <LinkControl id={id} label={field.label} value={value as string} onChange={onChange} />
      );
      break;
    case "actions":
      control = (
        <ActionsControl value={value as ActionItem[]} max={field.max} onChange={onChange} />
      );
      break;
    case "parts":
      control = (
        <PartsControl value={value as string[]} options={field.options} onChange={onChange} />
      );
      break;
    case "records":
      control = (
        <RecordsControl
          from={field.from}
          label={field.label}
          value={value as string[]}
          onChange={onChange}
        />
      );
      break;
    case "record":
      control = (
        <RecordControl
          id={id}
          from={field.from}
          value={value as string | null}
          onChange={onChange}
        />
      );
      break;
    case "quiz":
      control = <QuizControl value={value as QuizQuestion[]} max={field.max} onChange={onChange} />;
      break;
    case "points":
      control = (
        <PointsControl
          diagram={field.diagram}
          value={value as DiagramPoint[]}
          onChange={onChange}
        />
      );
      break;
    case "channels":
      control = <ChannelsControl value={value as Channel[]} max={field.max} onChange={onChange} />;
      break;
    case "blocks":
      control = <BlocksControl value={value as Block[]} onChange={onChange} />;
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

  return (
    <div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        <SortableList
          count={value.length}
          nameOf={(i) => value[i].label[locale] || `رابط ${i + 1}`}
          onMove={(from, to) => onChange(moved(value, from, to))}
        >
          {value.map((link, i) => {
            const name = link.label[locale] || `رابط ${i + 1}`;
            return (
              <SortableItem key={i} index={i}>
                {(drag) => (
                  <li
                    ref={drag.ref}
                    style={drag.style}
                    className={cn(
                      "space-y-1.5 p-2",
                      drag.dragging && "rounded-lg bg-card shadow-md"
                    )}
                  >
                    <div className="flex items-center gap-1">
                      <DragHandle handle={drag.handle} label={name} />
                      <Input
                        aria-label={`اسم الرابط ${i + 1}`}
                        dir={locale === "ar" ? "rtl" : "ltr"}
                        value={link.label[locale]}
                        onChange={(e) =>
                          update(i, { ...link, label: { ...link.label, [locale]: e.target.value } })
                        }
                        className="h-9"
                      />
                      <RowActions list={value} index={i} name={name} onChange={onChange} />
                    </div>
                    <LinkControl
                      label={`وجهة الرابط ${i + 1}`}
                      value={link.href}
                      kinds={["section", "page", "external"]}
                      onChange={(href) => update(i, { ...link, href })}
                    />
                  </li>
                )}
              </SortableItem>
            );
          })}
        </SortableList>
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
