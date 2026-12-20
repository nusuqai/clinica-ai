"use client";

import { videoEmbed } from "@/lib/website/video";
import { cn } from "@/lib/utils";

/** The video itself, with sound and controls: our file, or a player from its service. */
export function VideoPlayer({
  src,
  title,
  radius,
}: {
  src: string;
  title: string;
  radius?: number;
}) {
  const embed = videoEmbed(src);
  if (!embed)
    return (
      <video
        src={src}
        controls
        autoPlay
        playsInline
        className="max-h-[76vh] max-w-full"
        style={{ borderRadius: radius }}
      />
    );
  return (
    <iframe
      src={embed.src}
      title={title}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      className={cn(
        "max-w-full border-0 bg-surface",
        embed.tall ? "aspect-[9/16] h-[76vh]" : "aspect-video w-[min(90vw,960px)]"
      )}
      style={{ borderRadius: radius }}
    />
  );
}

/** The first moment of a video, when nobody chose a cover for it. */
export function VideoStill({ src }: { src: string }) {
  const embed = videoEmbed(src);
  const cls = "absolute inset-0 size-full object-cover";
  if (!embed)
    return <video src={src} muted playsInline preload="metadata" aria-hidden className={cls} />;
  return embed.cover ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={embed.cover} alt="" loading="lazy" className={cls} />
  ) : null;
}
