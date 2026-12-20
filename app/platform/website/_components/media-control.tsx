"use client";

import { ImageIcon, Upload, Video, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { videoEmbed } from "@/lib/website/video";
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
}: {
  kind: "image" | "video";
  value: string | null;
  onPick: (url: string) => void;
}) {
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
      if (added.length === 1 && !problem) onPick(added[0].url);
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
                aria-pressed={m.url === value}
                onClick={() => onPick(m.url)}
                className={cn(
                  "block w-full overflow-hidden rounded-xl border text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
                  m.url === value ? "border-primary ring-2 ring-primary" : "border-border"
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
            if (!problem) onPick(url);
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
