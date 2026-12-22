"use client";

import { Monitor, RotateCcw, Smartphone, Tablet } from "lucide-react";
import type { KeyboardEvent, PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  VIEW_DEVICES,
  VIEW_LIMITS,
  cleanView,
  resolvedSet,
  type ImageView,
  type ImageViewSet,
  type ViewDevice,
  type ViewShape,
} from "@/lib/website/image-view";
import { cn } from "@/lib/utils";
import { NumberControl } from "./number-control";
import { useStudio } from "./studio-provider";

const DEVICES: Record<ViewDevice, { label: string; icon: typeof Monitor }> = {
  desktop: { label: "كمبيوتر", icon: Monitor },
  tablet: { label: "تابلت", icon: Tablet },
  phone: { label: "هاتف", icon: Smartphone },
};

const SHAPES: { value: ViewShape; label: string }[] = [
  { value: "1/1", label: "مربع ١:١" },
  { value: "4/3", label: "أفقي ٤:٣" },
  { value: "3/2", label: "أفقي ٣:٢" },
  { value: "16/9", label: "عريض ١٦:٩" },
  { value: "21/9", label: "بانورامي ٢١:٩" },
  { value: "3/4", label: "طولي ٣:٤" },
  { value: "9/16", label: "طولي جدًا ٩:١٦" },
  { value: "height", label: "ارتفاع محدد" },
];

/** The option that means "nothing set here": the design, or the larger screen. */
const FOLLOW = "follow";

/**
 * How an image shows, one screen size at a time. The size being edited is the
 * preview's: switching here switches the preview, so every change is seen at
 * the size it applies to.
 */
export function ImageViewControl({
  id,
  label,
  value,
  sizing = true,
  image,
  onChange,
}: {
  id: string;
  label: string;
  value: unknown;
  /** False for a background picture: the frame is the whole section. */
  sizing?: boolean;
  /** The picture to pick the focus on, when the section has one. */
  image?: string | null;
  onChange: (value: ImageView) => void;
}) {
  const { device: studioDevice, setDevice } = useStudio();
  const device = studioDevice as ViewDevice;
  const view = cleanView(value);
  const own = view[device] ?? {};
  const seen = resolvedSet(view, device);
  const larger = VIEW_DEVICES[VIEW_DEVICES.indexOf(device) - 1];
  const followLabel = larger ? `مثل ${DEVICES[larger].label}` : "كما في التصميم";

  const set = (patch: Partial<ImageViewSet>) => {
    const next = Object.fromEntries(
      Object.entries({ ...own, ...patch }).filter(([, v]) => v !== undefined)
    ) as ImageViewSet;
    const rest = { ...view };
    if (Object.keys(next).length) rest[device] = next;
    else delete rest[device];
    onChange(rest);
  };

  const x = seen.x ?? 50;
  const y = seen.y ?? 50;
  const focusAt = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    set({
      x: Math.round(Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100))),
      y: Math.round(Math.min(100, Math.max(0, ((e.clientY - box.top) / box.height) * 100))),
    });
  };
  const nudge = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    // The picture is not mirrored, so left is left in any language.
    const move: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const by = move[e.key];
    if (!by) return;
    e.preventDefault();
    set({
      x: Math.min(100, Math.max(0, x + by[0])),
      y: Math.min(100, Math.max(0, y + by[1])),
    });
  };

  return (
    <div id={id} className="space-y-4 rounded-xl border border-border p-3">
      <div className="space-y-2">
        <ToggleGroup
          type="single"
          variant="outline"
          value={device}
          onValueChange={(d) => d && setDevice(d as ViewDevice)}
          aria-label={`مقاس الشاشة، ${label}`}
          className="grid w-full grid-cols-3"
        >
          {VIEW_DEVICES.map((d) => {
            const Icon = DEVICES[d].icon;
            return (
              <ToggleGroupItem key={d} value={d} className="relative gap-1.5 font-sans text-xs">
                <Icon className="size-3.5" />
                {DEVICES[d].label}
                {view[d] && (
                  <span
                    aria-label="معدّل"
                    className="absolute end-1.5 top-1.5 size-1.5 rounded-full bg-primary"
                  />
                )}
              </ToggleGroupItem>
            );
          })}
        </ToggleGroup>
        <p className="font-sans text-xs leading-relaxed text-muted-foreground">
          {larger
            ? `ما لم تغيّره هنا يتبع ${DEVICES[larger].label}.`
            : "الشاشات الأصغر تتبع هذه القيم حتى تغيّرها لها."}
        </p>
      </div>

      {sizing && (
        <>
          <Row label="الإطار">
            <Select
              dir="rtl"
              value={own.shape ?? FOLLOW}
              onValueChange={(v) =>
                set({
                  shape: v === FOLLOW ? undefined : (v as ViewShape),
                  height: v === "height" ? (seen.height ?? 360) : undefined,
                })
              }
            >
              <SelectTrigger aria-label={`شكل إطار ${label}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={FOLLOW}>{followLabel}</SelectItem>
                {SHAPES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Row>
          {seen.shape === "height" && (
            <Row label="الارتفاع">
              <NumberControl
                id={`${id}-height`}
                label={`ارتفاع ${label}`}
                value={seen.height ?? 360}
                min={VIEW_LIMITS.height.min}
                max={VIEW_LIMITS.height.max}
                step={10}
                unit="px"
                onChange={(height) => set({ height })}
              />
            </Row>
          )}
          <Row label="العرض">
            <NumberControl
              id={`${id}-width`}
              label={`عرض ${label}`}
              value={seen.width ?? 100}
              min={VIEW_LIMITS.width.min}
              max={VIEW_LIMITS.width.max}
              step={5}
              unit="%"
              onChange={(width) => set({ width })}
            />
            {(seen.width ?? 100) < 100 && (
              <Choice
                label={`محاذاة ${label}`}
                value={seen.align ?? "center"}
                options={[
                  { value: "start", label: "البداية" },
                  { value: "center", label: "المنتصف" },
                  { value: "end", label: "النهاية" },
                ]}
                onChange={(align) => set({ align: align as ImageViewSet["align"] })}
              />
            )}
          </Row>
        </>
      )}

      <Row label="الملاءمة">
        <Choice
          label={`ملاءمة ${label}`}
          value={seen.fit ?? "cover"}
          options={[
            { value: "cover", label: "تملأ الإطار" },
            { value: "contain", label: "الصورة كاملة" },
          ]}
          onChange={(fit) => set({ fit: fit as ImageViewSet["fit"] })}
        />
      </Row>

      <Row label="نقطة التركيز">
        <div
          role="slider"
          tabIndex={0}
          aria-label={`نقطة التركيز، ${label}`}
          aria-valuetext={`أفقيًا ${x}٪، رأسيًا ${y}٪`}
          aria-valuenow={x}
          aria-valuemin={0}
          aria-valuemax={100}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            focusAt(e);
          }}
          onPointerMove={(e) => e.buttons === 1 && focusAt(e)}
          onKeyDown={nudge}
          className={cn(
            "relative cursor-crosshair touch-none overflow-hidden rounded-lg border border-border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
            !image && "aspect-video"
          )}
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" draggable={false} className="block h-auto w-full select-none" />
          ) : (
            <span className="absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border border-dashed border-border/70" />
              ))}
            </span>
          )}
          <span
            aria-hidden
            className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary shadow-md"
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        </div>
        <p className="font-sans text-xs leading-relaxed text-muted-foreground">
          {image
            ? "اضغط الجزء الذي يجب أن يبقى ظاهرًا حين تُقص الصورة. الأسهم تحركه أيضًا."
            : "يُطبق على صور كل العناصر. أعلى الصورة مناسب للوجوه. الأسهم تحركه أيضًا."}
        </p>
      </Row>

      <Row label="التكبير">
        <NumberControl
          id={`${id}-zoom`}
          label={`تكبير ${label}`}
          value={seen.zoom ?? 100}
          min={VIEW_LIMITS.zoom.min}
          max={VIEW_LIMITS.zoom.max}
          step={5}
          unit="%"
          onChange={(zoom) => set({ zoom })}
        />
      </Row>

      {view[device] && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => set(Object.fromEntries(Object.keys(own).map((k) => [k, undefined])))}
          className="w-full"
        >
          <RotateCcw />
          {larger ? `اجعل ${DEVICES[device].label} ${followLabel}` : "رجوع لما في التصميم"}
        </Button>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="font-sans text-xs font-medium text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      value={value}
      onValueChange={(v) => v && onChange(v)}
      aria-label={label}
      className="grid w-full"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value} className="font-sans text-xs">
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
