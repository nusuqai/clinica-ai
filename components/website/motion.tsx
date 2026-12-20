"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { WORDS, useInView } from "./parts";
import { useSite } from "./site-root";

const REDUCED = "(prefers-reduced-motion: reduce)";
const onReducedChange = (notify: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** Nothing should move by itself: the visitor's setting, or the site's level. */
export function useCalm(): boolean {
  const { motion } = useSite();
  const reduced = useSyncExternalStore(
    onReducedChange,
    () => window.matchMedia(REDUCED).matches,
    () => false
  );
  return reduced || motion === "none";
}

// ─── Counting numbers ──────────────────────────────────────────────────────────

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/**
 * A number written any way ("+٥٠ ألف", "4.9", "20K+") that counts up the first
 * time it is seen. Screen readers get the final text only.
 */
export function CountUp({ text, className }: { text: string; className?: string }) {
  const { "data-in-view": seen, ref } = useInView<HTMLSpanElement>();
  const calm = useCalm();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!seen || calm) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, (now - start) / 1600);
      setProgress(1 - (1 - p) ** 4);
      if (p < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [seen, calm]);

  const match = text.match(/[0-9٠-٩][0-9٠-٩.,٫٬]*/);
  if (!match) return <span className={className}>{text}</span>;
  const number = match[0];
  const latin = toLatin(number).replace(/[,٬]/g, "").replace("٫", ".");
  const target = Number(latin);
  const decimals = latin.split(".")[1]?.length ?? 0;
  const shown =
    calm || progress === 1 || Number.isNaN(target)
      ? number
      : new Intl.NumberFormat(/[٠-٩]/.test(number) ? "ar-EG" : "en-US", {
          useGrouping: /[,٬]/.test(number),
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }).format(target * progress);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{text.replace(number, shown)}</span>
    </span>
  );
}

// ─── Slider ────────────────────────────────────────────────────────────────────

export const arrowClass =
  "flex size-11 shrink-0 items-center justify-center rounded-full border border-border text-heading transition-colors [transition-duration:var(--motion-fast)] hover:bg-secondary disabled:opacity-35 disabled:hover:bg-transparent";

/** Previous / next, pointing the right way in both languages. */
export function Arrows({
  onMove,
  atStart = false,
  atEnd = false,
  className,
}: {
  onMove: (by: -1 | 1) => void;
  atStart?: boolean;
  atEnd?: boolean;
  className?: string;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const Back = ar ? ChevronRight : ChevronLeft;
  const Forward = ar ? ChevronLeft : ChevronRight;
  return (
    <div className={cn("flex gap-2", className)}>
      <button
        type="button"
        disabled={atStart}
        onClick={() => onMove(-1)}
        aria-label={ar ? "السابق" : "Previous"}
        className={arrowClass}
      >
        <Back className="size-5" />
      </button>
      <button
        type="button"
        disabled={atEnd}
        onClick={() => onMove(1)}
        aria-label={ar ? "التالي" : "Next"}
        className={arrowClass}
      >
        <Forward className="size-5" />
      </button>
    </div>
  );
}

/**
 * A row to swipe, with arrows and dots. It is a normal scrolling list, so touch,
 * trackpad and keyboard work on their own.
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
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState({ index: 0, start: true, end: false });
  const [held, setHeld] = useState(false);
  const slides = Children.toArray(children);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const items = [...el.children] as HTMLElement[];
    const box = el.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === "rtl";
    // Distance of each slide from the edge (or middle) it snaps to.
    const distance = items.map((item) => {
      const r = item.getBoundingClientRect();
      if (focusCenter) return Math.abs((r.left + r.right) / 2 - (box.left + box.right) / 2);
      return Math.abs(rtl ? box.right - r.right : r.left - box.left);
    });
    const scrolled = Math.abs(el.scrollLeft);
    setAt({
      index: Math.max(0, distance.indexOf(Math.min(...distance))),
      start: scrolled < 4,
      end: scrolled > el.scrollWidth - el.clientWidth - 4,
    });
  }, [focusCenter]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, slides.length]);

  const go = useCallback(
    (index: number) => {
      const el = track.current;
      const item = el?.children[index] as HTMLElement | undefined;
      if (!el || !item) return;
      const r = item.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const rtl = getComputedStyle(el).direction === "rtl";
      const by = focusCenter
        ? (r.left + r.right) / 2 - (box.left + box.right) / 2
        : rtl
          ? r.right - box.right
          : r.left - box.left;
      el.scrollBy({ left: by, behavior: calm ? "auto" : "smooth" });
    },
    [calm, focusCenter]
  );

  // With one slide in focus, open on the middle one so both sides have company.
  useEffect(() => {
    const el = track.current;
    const item = el?.children[Math.floor((slides.length - 1) / 2)];
    if (!focusCenter || !el || !item) return;
    const r = item.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    el.scrollBy({ left: (r.left + r.right - box.left - box.right) / 2, behavior: "instant" });
  }, [focusCenter, slides.length]);

  useEffect(() => {
    if (!autoplay || held || calm || slides.length < 2) return;
    const timer = setInterval(() => go(at.end ? 0 : at.index + 1), 4500);
    return () => clearInterval(timer);
  }, [autoplay, held, calm, slides.length, at, go]);

  const scrolls = !(at.start && at.end);
  return (
    <div
      role="group"
      aria-label={label}
      className={className}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <ul
        ref={track}
        onScroll={measure}
        className="site-slider -my-3 flex snap-x snap-mandatory overflow-x-auto py-3"
        style={{
          gap,
          ...(focusCenter && { paddingInline: `calc((100% - ${itemWidth}) / 2)` }),
        }}
      >
        {slides.map((slide, i) => (
          <li
            key={i}
            className={cn(
              "shrink-0 transition-[transform,opacity] [transition-duration:var(--motion-slow)]",
              focusCenter ? "snap-center" : "snap-start",
              focusCenter && i !== at.index && "scale-[0.9] opacity-50"
            )}
            style={{ width: itemWidth }}
          >
            {slide}
          </li>
        ))}
      </ul>
      {scrolls && (
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex flex-wrap" aria-hidden>
            {slides.length <= 12 &&
              slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  onClick={() => go(i)}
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
            onMove={(by) => go(at.index + by)}
            atStart={at.start}
            atEnd={at.end}
            className={locale === "ar" ? undefined : "ms-auto"}
          />
        </div>
      )}
    </div>
  );
}

// ─── Moving strip ──────────────────────────────────────────────────────────────

/** Content that drifts sideways for ever. Stops under the pointer or by button. */
export function Marquee({
  children,
  seconds,
  gap = 16,
  reverse = false,
  label,
  className,
}: {
  children: ReactNode;
  seconds: number;
  gap?: number;
  reverse?: boolean;
  label: string;
  className?: string;
}) {
  const { locale } = useSite();
  const calm = useCalm();
  const [paused, setPaused] = useState(false);
  const ar = locale === "ar";
  const items = Children.toArray(children);
  if (calm)
    return (
      <ul
        aria-label={label}
        className={cn("site-slider flex overflow-x-auto", className)}
        style={{ gap }}
      >
        {items.map((item, i) => (
          <li key={i} className="shrink-0">
            {item}
          </li>
        ))}
      </ul>
    );
  // Few items would leave a hole, so one turn always holds at least eight.
  const turn = Array.from(
    { length: Math.max(1, Math.ceil(8 / Math.max(1, items.length))) },
    () => items
  ).flat();
  const row = (copy: number) => (
    <ul
      aria-hidden={copy > 0 || undefined}
      inert={copy > 0 ? true : undefined}
      aria-label={copy ? undefined : label}
      className="flex shrink-0"
      style={{ gap, paddingInlineEnd: gap }}
    >
      {turn.map((item, i) => (
        <li key={i} aria-hidden={i >= items.length || undefined} className="shrink-0">
          {item}
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn("site-marquee group/marquee relative", className)} data-paused={paused}>
      <div className="overflow-hidden">
        <div
          className="site-marquee-track flex w-max"
          style={
            {
              "--marquee-end": ar ? "50%" : "-50%",
              "--marquee-time": `${seconds}s`,
              animationDirection: reverse ? "reverse" : undefined,
            } as CSSProperties
          }
        >
          {row(0)}
          {row(1)}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={
          paused ? (ar ? "تشغيل الحركة" : "Play movement") : ar ? "إيقاف الحركة" : "Pause movement"
        }
        className="absolute bottom-2 end-2 flex size-9 items-center justify-center rounded-full bg-surface text-heading opacity-0 shadow-md transition-opacity focus-visible:opacity-100 group-hover/marquee:opacity-100"
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}

// ─── Full-screen view ──────────────────────────────────────────────────────────

/** Opens over the page, keeping the site's colours. Arrow keys move through it. */
export function Lightbox({
  open,
  onClose,
  onMove,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onMove?: (by: -1 | 1) => void;
  title: string;
  children: ReactNode;
}) {
  const { portal, locale } = useSite();
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal container={portal}>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgb(0_0_0/0.85)]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={(e) => {
            const forward = locale === "ar" ? "ArrowLeft" : "ArrowRight";
            const back = locale === "ar" ? "ArrowRight" : "ArrowLeft";
            if (e.key === forward) onMove?.(1);
            if (e.key === back) onMove?.(-1);
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 p-4 focus:outline-none"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <div className="flex w-full max-w-5xl items-center justify-between gap-4 text-[rgb(255_255_255)]">
            <DialogPrimitive.Title className="site-heading text-[length:var(--step-1)]">
              {title}
            </DialogPrimitive.Title>
            <DialogPrimitive.Close
              aria-label={WORDS.close[locale]}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface text-heading"
            >
              <X className="size-5" />
            </DialogPrimitive.Close>
          </div>
          {children}
          {onMove && (
            <div className="rounded-full bg-surface p-1">
              <Arrows onMove={onMove} />
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
