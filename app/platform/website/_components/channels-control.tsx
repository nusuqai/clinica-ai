"use client";

import { Plus } from "lucide-react";
import { CHANNEL_ICONS } from "@/components/website/channel-icons";
import { Input } from "@/components/ui/input";
import {
  CHANNELS,
  CHANNEL_TYPES,
  channelHref,
  newChannel,
  type Channel,
} from "@/lib/website/channels";
import { t } from "@/lib/website/types";
import { useEditorScope } from "./editor-scope";
import { LinkControl } from "./link-control";
import { FoldingList, Labelled, LocalText } from "./list-controls";
import { useStudio } from "./studio-provider";

/** The contact buttons a site has, and the ones it can still add. */
export function ChannelsControl({
  value,
  max,
  onChange,
}: {
  value: Channel[];
  max: number;
  onChange: (value: Channel[]) => void;
}) {
  const { locale } = useStudio();
  const { data } = useEditorScope();
  const available = CHANNEL_TYPES.filter(
    (type) => CHANNELS[type].repeat || !value.some((c) => c.type === type)
  );

  return (
    <FoldingList
      value={value}
      max={max}
      noun="زر"
      empty="لا توجد أزرار. اختر أول زر من الأسفل."
      titleOf={(c) => {
        const name = t(c.label, locale) || CHANNELS[c.type].name.ar;
        return channelHref(c, data, locale) ? name : `${name} (ناقص)`;
      }}
      leadOf={(c) => {
        const Icon = CHANNEL_ICONS[c.type];
        return <Icon className="size-4 shrink-0 text-muted-foreground" />;
      }}
      onChange={onChange}
      adder={(open) =>
        value.length >= max ? (
          <p className="mt-2 font-sans text-xs text-muted-foreground">
            وصلت للحد الأقصى ({max}). احذف زرًا لتضيف غيره.
          </p>
        ) : (
          <div role="group" aria-label="إضافة زر" className="mt-2 flex flex-wrap gap-1.5">
            {available.map((type) => {
              const Icon = CHANNEL_ICONS[type];
              const name = CHANNELS[type].name.ar;
              return (
                <button
                  key={type}
                  type="button"
                  aria-label={`إضافة ${name}`}
                  onClick={() => {
                    const added = newChannel(type);
                    onChange([...value, added]);
                    // Open it only when something still has to be typed.
                    if (type === "link" || !channelHref(added, data, locale)) open(value.length);
                  }}
                  className="flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-2.5 font-sans text-[13px] text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <Plus className="size-3.5 text-muted-foreground" />
                  <Icon className="size-4" />
                  {name}
                </button>
              );
            })}
          </div>
        )
      }
    >
      {(c, i, update) => {
        const { input, name } = CHANNELS[c.type];
        const fromClinic = channelHref({ ...c, value: "" }, data, locale) !== null;
        return (
          <>
            {!channelHref(c, data, locale) && (
              <p className="font-sans text-xs leading-relaxed text-foreground">
                لا يظهر هذا الزر للزوار حتى تكتب رابطه أو رقمه.
              </p>
            )}
            {input && (
              <Labelled
                label={fromClinic ? `${input.label} (فارغ = من بيانات العيادة)` : input.label}
              >
                <Input
                  dir="ltr"
                  aria-label={`${input.label} ${i + 1}`}
                  placeholder={input.placeholder}
                  value={c.value}
                  onChange={(e) => update({ ...c, value: e.target.value })}
                />
              </Labelled>
            )}
            {c.type === "link" && (
              <LinkControl
                label={`وجهة الزر ${i + 1}`}
                value={c.href}
                onChange={(href) => update({ ...c, href })}
              />
            )}
            {c.type === "whatsapp" && (
              <Labelled label="رسالة جاهزة (اختياري)">
                <LocalText
                  label={`رسالة واتساب ${i + 1}`}
                  multiline
                  value={c.message}
                  onChange={(message) => update({ ...c, message })}
                />
              </Labelled>
            )}
            <Labelled label={`اسم الزر (فارغ = ${t(name, locale)})`}>
              <LocalText
                label={`اسم الزر ${i + 1}`}
                value={c.label}
                onChange={(label) => update({ ...c, label })}
              />
            </Labelled>
          </>
        );
      }}
    </FoldingList>
  );
}
