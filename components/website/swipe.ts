"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { OWN_DRAG } from "./deck";
import { useSite } from "./site-root";

/** How far, in px, a drag must go to count as a swipe. */
const SWIPE_PX = 50;

/**
 * Lets the mouse and a finger move one-at-a-time content: drag it and it
 * follows a little, let go past a short distance and the next or previous item
 * comes. The direction follows the reading direction: in Arabic, dragging
 * toward the right brings the next one. Buttons, links and what is dragged for
 * its own sake (a video's bar, the before/after line) keep their own behaviour.
 */
export function useSwipe(onMove: (by: -1 | 1) => void, enabled = true) {
  const { locale } = useSite();
  const ar = locale === "ar";
  const start = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);

  const end = (x: number | null) => {
    const from = start.current;
    start.current = null;
    setOffset(0);
    if (from === null || x === null) return;
    const moved = x - from;
    if (Math.abs(moved) < SWIPE_PX) return;
    onMove((ar ? moved > 0 : moved < 0) ? 1 : -1);
  };

  const style: CSSProperties = {
    transform: offset ? `translateX(${offset * 0.5}px)` : undefined,
    transition: offset ? "none" : "transform var(--motion-fast) ease-out",
    touchAction: "pan-y",
  };
  const props = {
    style,
    className: "cursor-grab select-none active:cursor-grabbing",
    onDragStart: (e: { preventDefault: () => void }) => e.preventDefault(),
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if ((e.target as HTMLElement).closest(`${OWN_DRAG}, a, button`)) return;
      start.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (start.current !== null) setOffset(e.clientX - start.current);
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => end(e.clientX),
    onPointerCancel: () => end(null),
  };
  return enabled ? props : ({} as Partial<typeof props>);
}
