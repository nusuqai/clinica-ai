"use client";

import { useRef, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Variants } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

// RTL: "next" peeks on the left, so a forward move slides the new card in from
// the left and the old one out to the right (where "previous" sits).
const slide: Variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "-18%" : "18%",
    opacity: 0,
    scale: 0.92,
    rotate: dir > 0 ? -2 : 2,
  }),
  center: { x: 0, opacity: 1, scale: 1, rotate: 0 },
  exit: (dir: number) => ({
    x: dir > 0 ? "24%" : "-24%",
    opacity: 0,
    scale: 0.9,
    rotate: dir > 0 ? 2.5 : -2.5,
  }),
};
const spring = { type: "spring", stiffness: 300, damping: 32, mass: 0.9 } as const;

interface CardDeckProps<T> {
  items: T[];
  /** Index of the card in front. */
  index: number;
  onIndexChange: (index: number) => void;
  getKey: (item: T) => string;
  /** `interactive` is false for the peeking cards behind the active one. */
  renderCard: (item: T, index: number, interactive: boolean) => ReactNode;
  /** Wrap from the last card to the first (off while more pages can load). */
  wrap?: boolean;
  /** Called when the last loaded card comes to the front. */
  onReachEnd?: () => void;
  label: string;
}

/**
 * A stacked card deck: the active card in front, the previous and next cards
 * peeking behind it (on wider screens), side arrows, swipe and arrow keys.
 * RTL: "previous" sits on the right, "next" on the left.
 */
export function CardDeck<T>({
  items,
  index,
  onIndexChange,
  getKey,
  renderCard,
  wrap = true,
  onReachEnd,
  label,
}: CardDeckProps<T>) {
  const count = items.length;
  const dirRef = useRef(1);
  if (count === 0) return null;

  const idx = Math.min(Math.max(index, 0), count - 1);
  const canWrap = wrap && count >= 3;
  const prevIdx = idx > 0 ? idx - 1 : canWrap ? count - 1 : null;
  const nextIdx = idx < count - 1 ? idx + 1 : canWrap ? 0 : null;

  const go = (to: number | null, dir: 1 | -1) => {
    if (to === null) return;
    dirRef.current = dir;
    onIndexChange(to);
    if (to === count - 1) onReachEnd?.();
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          // RTL: the right arrow goes back, the left arrow goes forward.
          if (e.key === "ArrowRight") go(prevIdx, -1);
          else if (e.key === "ArrowLeft") go(nextIdx, 1);
        }}
        className="relative select-none overflow-hidden rounded-3xl px-[22px] py-4 outline-none focus-visible:ring-2 focus-visible:ring-accent/40 sm:px-[62px]"
      >
        {/* Soft glow behind the stack */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-12 bottom-6 top-10 rounded-full bg-[radial-gradient(circle,rgb(var(--brand-accent)/0.16)_0%,rgb(var(--brand-primary)/0.06)_50%,transparent_75%)] blur-2xl"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(prevIdx, -1)}
              disabled={prevIdx === null}
              aria-label="السابق"
              className="absolute right-0 top-1/2 z-40 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface text-heading shadow-[0_10px_22px_-10px_rgb(var(--brand-primary)/0.5)] transition-colors hover:border-accent hover:bg-accent hover:text-white disabled:opacity-35 sm:right-1 sm:h-[46px] sm:w-[46px]"
            >
              <ChevronRight className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => go(nextIdx, 1)}
              disabled={nextIdx === null}
              aria-label="التالي"
              className="absolute left-0 top-1/2 z-40 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-primary bg-primary text-white shadow-[0_10px_22px_-10px_rgb(var(--brand-primary)/0.5)] transition-colors hover:border-accent hover:bg-accent disabled:opacity-35 sm:left-1 sm:h-[46px] sm:w-[46px]"
            >
              <ChevronLeft className="h-[18px] w-[18px]" />
            </button>
          </>
        )}

        <div className="relative flex items-center justify-center">
          {prevIdx !== null && (
            <motion.div
              key={`prev-${getKey(items[prevIdx])}`}
              aria-hidden="true"
              onClick={() => go(prevIdx, -1)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.75 }}
              whileHover={{ opacity: 0.95 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="absolute inset-x-0 bottom-3 top-3 z-10 mx-auto hidden w-full max-w-[420px] cursor-pointer overflow-hidden rounded-[20px] border border-border shadow-[0_24px_48px_-16px_rgb(var(--brand-primary)/0.28)] [transform:translateX(17%)_scale(0.89)_rotate(1.75deg)] sm:block"
            >
              <div className="pointer-events-none h-full [&>*]:h-full">
                {renderCard(items[prevIdx], prevIdx, false)}
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-background/70 via-background/40 to-transparent" />
            </motion.div>
          )}
          {nextIdx !== null && (
            <motion.div
              key={`next-${getKey(items[nextIdx])}`}
              aria-hidden="true"
              onClick={() => go(nextIdx, 1)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.8 }}
              whileHover={{ opacity: 0.95 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="absolute inset-x-0 bottom-3 top-3 z-20 mx-auto hidden w-full max-w-[420px] cursor-pointer overflow-hidden rounded-[20px] border border-border shadow-[0_24px_48px_-16px_rgb(var(--brand-accent)/0.22),0_12px_28px_-14px_rgb(var(--brand-primary)/0.25)] [transform:translateX(-17%)_scale(0.89)_rotate(-1.75deg)] sm:block"
            >
              <div className="pointer-events-none h-full [&>*]:h-full">
                {renderCard(items[nextIdx], nextIdx, false)}
              </div>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/70 via-background/40 to-transparent" />
            </motion.div>
          )}

          {/* Mobile: stacked shadows hint at more cards */}
          {count > 1 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 -bottom-2 top-4 z-10 scale-95 rounded-[20px] border border-border bg-secondary shadow-[0_18px_36px_-18px_rgb(var(--brand-primary)/0.24)] sm:hidden"
            />
          )}
          {count > 2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 -bottom-4 top-6 z-[5] scale-90 rounded-[20px] border border-border bg-muted shadow-[0_18px_36px_-18px_rgb(var(--brand-primary)/0.2)] sm:hidden"
            />
          )}

          <AnimatePresence initial={false} mode="popLayout" custom={dirRef.current}>
            <motion.div
              key={getKey(items[idx])}
              custom={dirRef.current}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ ...spring, opacity: { duration: 0.22 } }}
              // Swipe: drag the card sideways; a short fling is enough.
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              dragSnapToOrigin
              onDragEnd={(_, info) => {
                if (info.offset.x > 60 || info.velocity.x > 450) go(nextIdx, 1);
                else if (info.offset.x < -60 || info.velocity.x < -450) go(prevIdx, -1);
              }}
              aria-live="polite"
              className="relative z-30 mx-auto w-full max-w-[430px] cursor-grab touch-pan-y rounded-[20px] shadow-[0_28px_60px_-18px_rgb(var(--brand-primary)/0.28),0_12px_30px_-16px_rgb(var(--brand-accent)/0.22)] active:cursor-grabbing"
            >
              {renderCard(items[idx], idx, true)}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
