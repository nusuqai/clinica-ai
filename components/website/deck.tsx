"use client";

import { motion, useDragControls } from "framer-motion";
import { Children, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Arrows } from "./motion";
import { useSite } from "./site-root";

/** What is dragged for its own sake: the before/after line, a video's time bar. */
export const OWN_DRAG = "input, video, select, textarea";

/** Beside a deck: what the front card is about, in more words than fit on it. */
export interface DeckPanel {
  image: string | null;
  /** One for each card, in the same order. */
  items: { title: string; text: string }[];
}

const PLACES = {
  front: { z: 30, shift: 0, scale: 1, tilt: 0, opacity: 1 },
  next: { z: 20, shift: 17, scale: 0.89, tilt: 1.75, opacity: 0.8 },
  previous: { z: 10, shift: -17, scale: 0.89, tilt: -1.75, opacity: 0.7 },
  away: { z: 0, shift: 0, scale: 0.8, tilt: 0, opacity: 0 },
};

/**
 * The deck of the clinic landing page: one card in front, the previous and the
 * next leaning out from behind it. Swipe, arrows, arrow keys, or press the card
 * behind. All cards share one cell, so the page never jumps with their height.
 */
export function Deck({
  children,
  label,
  width = 430,
  radius,
  panel,
}: {
  children: ReactNode;
  label: string;
  /** Widest a card gets, in px. */
  width?: number;
  radius: number;
  panel?: DeckPanel;
}) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const cards = Children.toArray(children);
  const count = cards.length;
  const [chosen, setAt] = useState(0);
  const drag = useDragControls();
  const dragged = useRef(false);
  if (!count) return null;

  const at = Math.min(chosen, count - 1);
  // With two cards, the same one cannot wait on both sides.
  const loops = count > 2;
  const target = (by: number) => (loops ? (at + by + count) % count : at + by);
  const move = (by: number) => {
    const to = target(by);
    if (to >= 0 && to < count) setAt(to);
  };
  const placeOf = (i: number): keyof typeof PLACES =>
    i === at ? "front" : i === target(1) ? "next" : i === target(-1) ? "previous" : "away";
  // "Next" leans towards where the text ends.
  const way = ar ? -1 : 1;

  const deck = (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "ArrowLeft") move(ar ? 1 : -1);
        if (e.key === "ArrowRight") move(ar ? -1 : 1);
      }}
      className="relative mx-auto w-full min-w-0 select-none py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-16"
      // Room for the cards that lean out, and no more: the arrows stay close.
      style={{ borderRadius: radius, maxWidth: width * 1.25 + 128 }}
    >
      <ul className="mx-auto grid" style={{ maxWidth: width }}>
        {cards.map((card, i) => {
          const name = placeOf(i);
          const place = PLACES[name];
          const front = name === "front";
          const waiting = name === "next" || name === "previous";
          return (
            <li
              key={i}
              aria-hidden={!front || undefined}
              onClick={waiting ? () => move(name === "next" ? 1 : -1) : undefined}
              className={cn(
                "min-w-0 transition-[transform,opacity] [grid-area:1/1] [transition-duration:var(--motion-slow)] [transition-timing-function:var(--motion-ease)]",
                waiting && "cursor-pointer",
                name === "away" && "pointer-events-none"
              )}
              style={{
                zIndex: place.z,
                opacity: place.opacity,
                transform: `translateX(${place.shift * way}%) scale(${place.scale}) rotate(${place.tilt * way}deg)`,
              }}
            >
              <motion.div
                inert={!front}
                drag={front && count > 1 ? "x" : false}
                dragControls={drag}
                dragListener={false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.35}
                dragSnapToOrigin
                onPointerDown={(e) => {
                  dragged.current = false;
                  if (front && !(e.target as HTMLElement).closest(OWN_DRAG)) drag.start(e);
                }}
                onDragStart={() => {
                  dragged.current = true;
                }}
                onDragEnd={(_, { offset, velocity }) => {
                  const pull = offset.x + velocity.x * 0.15;
                  if (Math.abs(pull) > 60) move(pull > 0 === ar ? 1 : -1);
                }}
                className={cn(
                  "h-full touch-pan-y shadow-[0_24px_48px_-20px_rgb(0_0_0/0.35)]",
                  front && count > 1 && "cursor-grab active:cursor-grabbing"
                )}
                style={{ borderRadius: radius }}
              >
                {/* A swipe that ends on a link is not a click, and photos are
                    not picked up on their own. */}
                <div
                  className="h-full"
                  onDragStart={(e) => e.preventDefault()}
                  onClickCapture={(e) => {
                    if (!dragged.current) return;
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {card}
                </div>
              </motion.div>
            </li>
          );
        })}
      </ul>
      {count > 1 && (
        <Arrows
          onMove={move}
          atStart={!loops && at === 0}
          atEnd={!loops && at === count - 1}
          className="relative z-40 mt-8 justify-center sm:pointer-events-none sm:absolute sm:inset-x-1 sm:top-1/2 sm:mt-0 sm:-translate-y-1/2 sm:justify-between [&>button]:pointer-events-auto [&>button]:bg-surface"
        />
      )}
    </div>
  );
  if (!panel) return deck;
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-10">
      {deck}
      <Panel panel={panel} at={at} radius={radius} />
    </div>
  );
}

function Panel({ panel, at, radius }: { panel: DeckPanel; at: number; radius: number }) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const total = panel.items.length;
  const number = (n: number) => n.toLocaleString(ar ? "ar-EG" : "en-US");
  return (
    <div
      data-tone="gradient-deep"
      className="relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden p-7 text-text lg:min-h-[440px] lg:p-9"
      style={{ borderRadius: radius }}
    >
      {panel.image && (
        // Clear at the top and gone behind the words.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={panel.image}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-10 size-full object-cover opacity-60 mix-blend-luminosity [mask-image:linear-gradient(to_bottom,black,transparent_62%)]"
        />
      )}
      {/* Every text is laid out, so the panel keeps the height of the longest. */}
      <div className="grid" aria-live="polite">
        {panel.items.map((item, i) => (
          <div
            key={i}
            aria-hidden={i !== at || undefined}
            className={cn(
              "self-end transition-opacity [grid-area:1/1] [transition-duration:var(--motion-slow)]",
              i !== at && "invisible opacity-0"
            )}
          >
            <h3 className="site-heading text-[length:var(--step-4)] text-heading">{item.title}</h3>
            {item.text && (
              <p className="mt-3 line-clamp-5 text-[length:var(--step-1)]">{item.text}</p>
            )}
          </div>
        ))}
      </div>
      {total > 1 && (
        <div className="mt-7 flex items-center gap-4">
          <div aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-text/20">
            <div
              className="h-full origin-left rounded-full bg-brand-ink transition-transform [transition-duration:var(--motion-slow)] rtl:origin-right"
              style={{ transform: `scaleX(${(at + 1) / total})` }}
            />
          </div>
          <p className="font-bold tabular-nums text-heading">
            {ar ? `${number(at + 1)} من ${number(total)}` : `${at + 1} of ${total}`}
          </p>
        </div>
      )}
    </div>
  );
}
