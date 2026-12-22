"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { WORDS, useInView } from "./parts";
import { useSite } from "./site-root";
import { useSwipe } from "./swipe";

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
  // The page arrives with the real number; counting starts once scripts run.
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    if (!calm) setProgress(0);
  }, [calm]);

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

// ─── Arrows ────────────────────────────────────────────────────────────────────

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

// ─── Full-screen view ──────────────────────────────────────────────────────────

/** The viewer's content, dragged by mouse or finger to the next or previous item. */
function Swipeable({ onMove, children }: { onMove?: (by: -1 | 1) => void; children: ReactNode }) {
  const swipe = useSwipe((by) => onMove?.(by), !!onMove);
  return (
    <div {...swipe} className={cn("flex w-full justify-center", swipe.className)}>
      {children}
    </div>
  );
}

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
          <Swipeable onMove={onMove}>{children}</Swipeable>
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
