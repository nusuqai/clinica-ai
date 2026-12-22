"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { GripVertical } from "lucide-react";
import { useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Every list in the studio is put in order by dragging: with the mouse, a
 * finger, or the keyboard (Space on the handle, the arrows, Space again).
 * Items are known by their place, which is all the lists here have.
 */
export function SortableList({
  count,
  onMove,
  grid = false,
  nameOf,
  children,
}: {
  count: number;
  /** An item moved from one place to another. */
  onMove: (from: number, to: number) => void;
  /** Items in rows and columns (photos), not one under another. */
  grid?: boolean;
  /** What to call an item when telling a screen reader where it went. */
  nameOf: (index: number) => string;
  children: ReactNode;
}) {
  const sensors = useSensors(
    // A few pixels before a drag starts, so a press still clicks.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const ids = Array.from({ length: count }, (_, i) => String(i));
  const name = (id: string | number) => nameOf(Number(id));
  const place = (id: string | number) => `المكان ${Number(id) + 1} من ${count}`;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `التقطت ${name(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${name(active.id)} الآن في ${place(over.id)}.` : ""),
    onDragEnd: ({ active, over }) =>
      over ? `وُضع ${name(active.id)} في ${place(over.id)}.` : `أُلغي نقل ${name(active.id)}.`,
    onDragCancel: ({ active }) => `أُلغي نقل ${name(active.id)}.`,
  };
  return (
    <DndContext
      id={useId()}
      sensors={sensors}
      collisionDetection={closestCenter}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "لترتيبه: اضغط المسافة، ثم الأسهم، ثم المسافة لتضعه، أو Escape للإلغاء.",
        },
      }}
      onDragEnd={({ active, over }) => {
        if (over && over.id !== active.id) onMove(Number(active.id), Number(over.id));
      }}
    >
      <SortableContext
        items={ids}
        strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** What a row needs to be dragged: its box, and a handle (or the whole row) to hold. */
export interface Drag {
  ref: (node: HTMLElement | null) => void;
  style: CSSProperties;
  dragging: boolean;
  handle: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
}

/** One item of a SortableList, by its place. */
export function SortableItem({
  index,
  grid = false,
  children,
}: {
  index: number;
  grid?: boolean;
  children: (drag: Drag) => ReactNode;
}) {
  const s = useSortable({ id: String(index) });
  const t = s.transform;
  return children({
    ref: s.setNodeRef,
    style: {
      // A list moves only up and down; photos move both ways.
      transform: t
        ? `translate3d(${grid ? Math.round(t.x) : 0}px, ${Math.round(t.y)}px, 0)`
        : undefined,
      transition: s.transition,
      position: "relative",
      zIndex: s.isDragging ? 10 : undefined,
    },
    dragging: s.isDragging,
    handle: { attributes: s.attributes, listeners: s.listeners },
  });
}

/** The grip to drag a row by. It is also where the keyboard picks it up. */
export function DragHandle({
  handle,
  label,
  className,
}: {
  handle: Drag["handle"];
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      {...handle.attributes}
      {...handle.listeners}
      aria-label={`اسحب لترتيب ${label}`}
      className={cn(
        "flex h-9 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 active:cursor-grabbing",
        className
      )}
    >
      <GripVertical className="size-4" />
    </button>
  );
}

/** Moves one item to another place, the rest keeping their order. */
export function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
