"use client";

import AutoScroll from "embla-carousel-auto-scroll";
import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { WheelGesturesPlugin } from "embla-carousel-wheel-gestures";
import { Pause, Play } from "lucide-react";
import { Children, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { OWN_DRAG } from "./deck";
import { Arrows, useCalm } from "./motion";
import { useSite } from "./site-root";

type Api = NonNullable<UseEmblaCarouselType[1]>;

/**
 * Swiping starts anywhere on a slide, except on what is itself dragged: the
 * before/after line, a video's time bar.
 */
const swipeable = (_: Api, e: MouseEvent | TouchEvent) =>
  !(e.target as HTMLElement).closest(OWN_DRAG);

/**
 * A row to swipe: by finger, by mouse drag, or with two fingers on a trackpad.
 * Arrows and dots stay for those who prefer them. Built on Embla.
 */
export function Slider({
  children,
  itemWidth,
  gap = 20,
  label,
  autoplay = false,
  focusCenter = false,
  className,
}: {
  children: ReactNode;
  /** CSS width of one slide, e.g. "min(82vw, 340px)". */
  itemWidth: string;
  gap?: number;
  label: string;
  autoplay?: boolean;
  /** The slide in the middle stands out; the others step back. */
  focusCenter?: boolean;
  className?: string;
}) {
  const { locale } = useSite();
  const calm = useCalm();
  const slides = Children.toArray(children);
  const [plugins] = useState(() => [WheelGesturesPlugin()]);
  const playing = autoplay && !calm;
  const allPlugins = useMemo(
    () =>
      playing
        ? [...plugins, Autoplay({ delay: 4500, stopOnInteraction: false, stopOnMouseEnter: true })]
        : plugins,
    [playing, plugins]
  );
  const [ref, api] = useEmblaCarousel(
    {
      direction: locale === "ar" ? "rtl" : "ltr",
      align: focusCenter ? "center" : "start",
      containScroll: focusCenter ? false : "trimSnaps",
      // With one slide in focus, open on the middle one so both sides have company.
      startIndex: focusCenter ? Math.floor((slides.length - 1) / 2) : 0,
      watchDrag: swipeable,
    },
    allPlugins
  );
  const [at, setAt] = useState({ index: 0, count: 0, start: true, end: true });

  useEffect(() => {
    if (!api) return;
    const read = () =>
      setAt({
        index: api.selectedScrollSnap(),
        count: api.scrollSnapList().length,
        start: !api.canScrollPrev(),
        end: !api.canScrollNext(),
      });
    read();
    api.on("select", read).on("reInit", read);
    return () => void api.off("select", read).off("reInit", read);
  }, [api]);

  return (
    <div role="group" aria-roledescription="carousel" aria-label={label} className={className}>
      <div ref={ref} className="-my-3 overflow-hidden py-3">
        <ul className="flex cursor-grab touch-pan-y active:cursor-grabbing">
          {slides.map((slide, i) => (
            <li
              key={i}
              className={cn(
                "min-w-0 shrink-0 transition-[transform,opacity] [transition-duration:var(--motion-slow)]",
                focusCenter && i !== at.index && "scale-[0.9] opacity-50"
              )}
              style={{ flexBasis: itemWidth, marginInlineEnd: gap }}
            >
              {slide}
            </li>
          ))}
        </ul>
      </div>
      {at.count > 1 && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex flex-wrap" aria-hidden>
            {at.count <= 12 &&
              Array.from({ length: at.count }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  onClick={() => api?.scrollTo(i, calm)}
                  className="group px-1 py-3"
                >
                  <span
                    className={cn(
                      "block h-1.5 rounded-full transition-[width,background-color] [transition-duration:var(--motion-fast)]",
                      i === at.index ? "w-7 bg-brand-ink" : "w-3 bg-border group-hover:bg-brand-ink"
                    )}
                  />
                </button>
              ))}
          </div>
          <Arrows
            onMove={(by) => api?.scrollTo(at.index + by, calm)}
            atStart={at.start}
            atEnd={at.end}
            className="ms-auto"
          />
        </div>
      )}
    </div>
  );
}

/**
 * One item at a time, filling its frame: photos of one place, for instance.
 * Dragged by mouse or finger, the next item slides in under the cursor; dots
 * pick one. With `autoplay` it moves on by itself, waiting under the pointer
 * and while something inside has focus, and never when calm is asked for.
 * The frame's size comes from `className`.
 */
export function Slides({
  children,
  label,
  autoplay = false,
  delay = 5000,
  className,
}: {
  children: ReactNode;
  label: string;
  autoplay?: boolean;
  delay?: number;
  className?: string;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const calm = useCalm();
  const slides = Children.toArray(children);
  const many = slides.length > 1;
  const playing = autoplay && many && !calm;
  const plugins = useMemo(
    () => [
      WheelGesturesPlugin(),
      ...(playing
        ? [
            Autoplay({
              delay,
              stopOnInteraction: false,
              stopOnMouseEnter: true,
              stopOnFocusIn: true,
            }),
          ]
        : []),
    ],
    [playing, delay]
  );
  const [ref, api] = useEmblaCarousel(
    { direction: ar ? "rtl" : "ltr", loop: many, watchDrag: many ? swipeable : false },
    plugins
  );
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (!api) return;
    const read = () => setAt(api.selectedScrollSnap());
    read();
    api.on("select", read).on("reInit", read);
    return () => void api.off("select", read).off("reInit", read);
  }, [api]);

  return (
    <div
      role={many ? "group" : undefined}
      aria-roledescription={many ? (ar ? "صور متتابعة" : "carousel") : undefined}
      aria-label={many ? label : undefined}
      className={cn("relative overflow-hidden", className)}
    >
      <div ref={ref} className="absolute inset-0 overflow-hidden">
        <ul
          className={cn(
            "flex h-full touch-pan-y [&_img]:pointer-events-none [&_img]:select-none",
            many && "cursor-grab active:cursor-grabbing"
          )}
        >
          {slides.map((slide, i) => (
            <li
              key={i}
              aria-hidden={many && i !== at ? true : undefined}
              className="relative h-full min-w-0 shrink-0 grow-0 basis-full"
            >
              {slide}
            </li>
          ))}
        </ul>
      </div>
      {many && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
          <div className="pointer-events-auto flex rounded-full bg-foreground/45 px-1.5 backdrop-blur-sm">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={
                  ar ? `الصورة ${i + 1} من ${slides.length}` : `Photo ${i + 1} of ${slides.length}`
                }
                aria-current={i === at || undefined}
                onClick={() => api?.scrollTo(i, calm)}
                className="group flex h-7 items-center px-1 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full bg-background transition-[width,opacity] [transition-duration:var(--motion-fast)] group-focus-visible:ring-2 group-focus-visible:ring-background group-focus-visible:ring-offset-1 group-focus-visible:ring-offset-foreground",
                    i === at ? "w-5 opacity-100" : "w-1.5 opacity-60 group-hover:opacity-90"
                  )}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Content that drifts sideways for ever. It can be swiped like a slider, waits
 * under the pointer, and stops by button.
 */
export function Marquee({
  children,
  seconds,
  gap = 16,
  reverse = false,
  label,
  className,
}: {
  children: ReactNode;
  /** How long one whole turn takes. */
  seconds: number;
  gap?: number;
  reverse?: boolean;
  label: string;
  className?: string;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const calm = useCalm();
  const [paused, setPaused] = useState(false);
  const items = Children.toArray(children);
  // How often the items repeat to fill the screen, and px per frame.
  const [fit, setFit] = useState({ copies: 2, speed: 1 });
  const { copies, speed } = fit;
  const moving = !calm && !paused;
  const plugins = useMemo(
    () => [
      WheelGesturesPlugin(),
      ...(moving
        ? [
            AutoScroll({
              speed,
              direction: reverse ? "backward" : "forward",
              startDelay: 0,
              stopOnInteraction: false,
              stopOnMouseEnter: true,
            }),
          ]
        : []),
    ],
    [moving, speed, reverse]
  );
  const [ref, api] = useEmblaCarousel(
    { direction: ar ? "rtl" : "ltr", loop: true, dragFree: true, align: "start" },
    plugins
  );

  useEffect(() => {
    if (!api) return;
    const measure = () => {
      const slides = api.slideNodes().slice(0, items.length);
      const turn = slides.reduce((sum, el) => sum + el.offsetWidth + gap, 0);
      if (!turn) return;
      const next = {
        copies: Math.max(2, Math.ceil((api.rootNode().offsetWidth * 2) / turn)),
        speed: Math.max(0.2, turn / seconds / 60),
      };
      setFit((old) =>
        old.copies === next.copies && Math.abs(old.speed - next.speed) < 0.02 ? old : next
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(api.rootNode());
    return () => observer.disconnect();
  }, [api, items.length, gap, seconds]);

  return (
    <div className={cn("group/marquee relative", className)}>
      <div ref={ref} className="overflow-hidden">
        <ul aria-label={label} className="flex cursor-grab touch-pan-y active:cursor-grabbing">
          {Array.from({ length: copies }, (_, copy) =>
            items.map((item, i) => (
              <li
                key={`${copy}-${i}`}
                aria-hidden={copy > 0 || undefined}
                inert={copy > 0 || undefined}
                className="shrink-0"
                style={{ marginInlineEnd: gap }}
              >
                {item}
              </li>
            ))
          )}
        </ul>
      </div>
      {!calm && (
        <button
          type="button"
          onClick={() => setPaused(!paused)}
          aria-label={
            paused
              ? ar
                ? "تشغيل الحركة"
                : "Play movement"
              : ar
                ? "إيقاف الحركة"
                : "Pause movement"
          }
          className="absolute bottom-2 end-2 flex size-9 items-center justify-center rounded-full bg-surface text-heading opacity-0 shadow-md transition-opacity focus-visible:opacity-100 group-hover/marquee:opacity-100"
        >
          {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
        </button>
      )}
    </div>
  );
}
