"use client";

import { ImageIcon, Plus, Star, Upload, Video, X } from "lucide-react";
import { useRef, useState, useTransition, type PointerEventHandler } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { videoEmbed } from "@/lib/website/video";
import { DragHandle, SortableItem, SortableList, moved } from "./sortable";
import { useMediaLibrary } from "./media-library";

/** An image or video: what is chosen now, and a way to the website's library. */
export function MediaControl({
  id,
  kind,
  label,
  value,
  onChange,
}: {
  id?: string;
  kind: "image" | "video";
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const image = kind === "image";
  return (
    <div className="flex items-center gap-2">
      <button
        id={id}
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-border p-1.5 text-start font-sans text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        <Thumb kind={kind} url={value} className="size-11 shrink-0 rounded-lg" />
        <span className="sr-only">{label}: </span>
        {value ? "تغيير" : image ? "اختر صورة أو ارفعها" : "اختر فيديو أو ارفعه"}
      </button>
      {value && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`إزالة ${label}`}
          onClick={() => onChange(null)}
        >
          <X />
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{image ? "صور الموقع" : "فيديوهات الموقع"}</DialogTitle>
            <DialogDescription>
              ملفات مخصصة للموقع فقط، منفصلة عن صور المرضى وملفاتهم.
            </DialogDescription>
          </DialogHeader>
          <Library
            kind={kind}
            value={value}
            onPick={(url) => {
              onChange(url);
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Library({
  kind,
  value,
  onPick,
  onAddMany,
}: {
  kind: "image" | "video";
  /** What is chosen now: one file, or several. */
  value: string | string[] | null;
  onPick: (url: string) => void;
  /** Several can be chosen: every upload and link is added. */
  onAddMany?: (urls: string[]) => void;
}) {
  const picked = (url: string) => (Array.isArray(value) ? value.includes(url) : url === value);
  const { media, add, addLink } = useMediaLibrary();
  const [busy, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const image = kind === "image";

  const upload = (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    start(async () => {
      const { added, problem } = await add(list, kind);
      setProblem(problem);
      if (onAddMany) onAddMany(added.map((a) => a.url));
      else if (added.length === 1 && !problem) onPick(added[0].url);
    });
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center font-sans text-sm text-muted-foreground transition-colors",
          over ? "border-primary bg-muted" : "border-border"
        )}
      >
        <Button loading={busy} onClick={() => input.current?.click()}>
          <Upload />
          {image ? "ارفع صورًا" : "ارفع فيديو"}
        </Button>
        {image
          ? "أو اسحبها إلى هنا. حتى ١٠ ميجابايت للصورة."
          : "أو اسحبه إلى هنا. MP4 حتى ٥٠ ميجابايت. للفيديو الأطول استخدم رابط يوتيوب أو إنستجرام."}
        <input
          ref={input}
          type="file"
          accept={image ? "image/*" : "video/*"}
          multiple={image}
          aria-label={image ? "ملفات الصور" : "ملف الفيديو"}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {problem && (
        <p role="alert" className="font-sans text-sm text-destructive">
          {problem}
        </p>
      )}
      <ul className="grid max-h-[40vh] grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-4">
        {media
          .filter((m) => m.kind === kind)
          .map((m) => (
            <li key={m.url}>
              <button
                type="button"
                aria-label={m.label}
                aria-pressed={picked(m.url)}
                onClick={() => onPick(m.url)}
                className={cn(
                  "block w-full overflow-hidden rounded-xl border text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                  picked(m.url) ? "border-primary ring-2 ring-primary" : "border-border"
                )}
              >
                <Thumb kind={kind} url={m.url} className="aspect-square w-full" />
                <span className="block truncate px-2 py-1.5 font-sans text-xs text-muted-foreground">
                  {m.label}
                </span>
              </button>
            </li>
          ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const url = address.trim();
          if (!url) return;
          start(async () => {
            const problem = await addLink(url, kind);
            setProblem(problem);
            if (problem) return;
            setAddress("");
            if (onAddMany) onAddMany([url]);
            else onPick(url);
          });
        }}
      >
        <Input
          dir="ltr"
          aria-label="عنوان من الإنترنت"
          placeholder={image ? "https://example.com/photo.jpg" : "https://youtube.com/watch?v=…"}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={busy || !address.trim()}>
          استخدم الرابط
        </Button>
      </form>
    </div>
  );
}

/**
 * Several images in order, dragged into place. The first is the cover: it
 * stands alone where only one photo is shown. Opens the same library, where each click adds or takes
 * away a photo and every upload is added.
 */
export function ImagesControl({
  label,
  max,
  value,
  onChange,
}: {
  label: string;
  max: number;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const full = value.length >= max;
  const add = (urls: string[]) =>
    onChange([...value, ...urls.filter((u) => !value.includes(u))].slice(0, max));
  const toggle = (url: string) => {
    if (value.includes(url)) onChange(value.filter((u) => u !== url));
    else if (!full) add([url]);
  };
  const toFront = (i: number) => onChange([value[i], ...value.slice(0, i), ...value.slice(i + 1)]);

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul aria-label={label} className="grid grid-cols-3 gap-2">
          <SortableList
            grid
            count={value.length}
            nameOf={(i) => `الصورة ${i + 1}`}
            onMove={(from, to) => onChange(moved(value, from, to))}
          >
            {value.map((url, i) => (
              <SortableItem key={url} index={i} grid>
                {(drag) => (
                  <li
                    ref={drag.ref}
                    // The whole photo drags with a mouse. On touch screens the grip does,
                    // so a swipe over the photos still scrolls the panel; it also takes the keyboard.
                    onPointerDown={
                      drag.handle.listeners?.onPointerDown as PointerEventHandler | undefined
                    }
                    style={drag.style}
                    className={cn(
                      "relative cursor-grab overflow-hidden rounded-lg border border-border bg-muted",
                      drag.dragging && "cursor-grabbing shadow-md"
                    )}
                  >
                    <Thumb kind="image" url={url} className="aspect-[4/3] w-full" />
                    {i === 0 ? (
                      <span className="absolute start-1.5 top-1.5 rounded-md bg-background/90 px-1.5 py-0.5 font-sans text-[11px] font-medium text-foreground">
                        الغلاف
                      </span>
                    ) : (
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        aria-label={`اجعل الصورة ${i + 1} الغلاف`}
                        title="اجعلها الغلاف"
                        onClick={() => toFront(i)}
                        className="absolute start-1.5 top-1.5 bg-background/90 hover:bg-background"
                      >
                        <Star />
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="icon-sm"
                      aria-label={`إزالة الصورة ${i + 1}`}
                      onClick={() => onChange(value.filter((u) => u !== url))}
                      className="absolute end-1.5 top-1.5 bg-background/90 hover:bg-background"
                    >
                      <X />
                    </Button>
                    <DragHandle
                      handle={drag.handle}
                      label={`الصورة ${i + 1}`}
                      className="absolute bottom-1.5 start-1.5 h-8 w-8 bg-background/90 text-foreground hover:bg-background"
                    />
                  </li>
                )}
              </SortableItem>
            ))}
          </SortableList>
        </ul>
      )}
      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" size="sm" disabled={full} onClick={() => setOpen(true)}>
          <Plus />
          {value.length ? "أضف صورًا" : "اختر صورًا أو ارفعها"}
        </Button>
        {value.length > 0 && (
          <span className="font-sans text-xs tabular-nums text-muted-foreground">
            {value.length} من {max}
          </span>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
            <DialogDescription>
              اضغط صورة لتضيفها أو تزيلها. كل ما ترفعه يُضاف. حتى {max} صورة.
            </DialogDescription>
          </DialogHeader>
          <Library kind="image" value={value} onPick={toggle} onAddMany={add} />
          <DialogFooter>
            <Button onClick={() => setOpen(false)}>تم</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Thumb({
  kind,
  url,
  className,
}: {
  kind: "image" | "video";
  url: string | null;
  className?: string;
}) {
  const Icon = kind === "image" ? ImageIcon : Video;
  if (!url)
    return (
      <span className={cn("flex items-center justify-center bg-muted", className)}>
        <Icon className="size-5 text-muted-foreground" />
      </span>
    );
  const embed = kind === "video" ? videoEmbed(url) : null;
  if (embed && !embed.cover)
    return (
      <span className={cn("flex items-center justify-center bg-muted", className)}>
        <Video className="size-5 text-muted-foreground" />
      </span>
    );
  return kind === "image" || embed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={embed?.cover ?? url}
      alt=""
      loading="lazy"
      className={cn("object-cover", className)}
    />
  ) : (
    <video
      src={url}
      muted
      playsInline
      preload="metadata"
      className={cn("object-cover", className)}
    />
  );
}
