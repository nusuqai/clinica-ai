"use client";

import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  MonitorSmartphone,
  Moon,
} from "lucide-react";
import { SCREEN_NAMES, variesByScreen } from "@/lib/website/screens";
import { fullConfig, isEmptySection, variantOf } from "@/components/website/define";
import { getSiteComponent } from "@/components/website/registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t, type L10n, type SiteData, type SiteSection } from "@/lib/website/types";

/** What differs between screen sizes, in a few words. */
function screenNote(section: SiteSection) {
  const parts = [
    ...(section.hideOn ?? []).map((s) => `مخفي على ${SCREEN_NAMES[s]}`),
    ...(["tablet", "phone"] as const)
      .filter((s) => section.screens?.[s])
      .map((s) => `تصميم خاص بـ${SCREEN_NAMES[s]}`),
  ];
  return parts.join("، ");
}

/** A section's name, with its heading (or shape) to tell two of a kind apart. */
export function sectionTitle(section: SiteSection) {
  const component = getSiteComponent(section.component);
  if (!component) return { name: section.component, heading: "" };
  const heading = fullConfig(component, section).heading as L10n | undefined;
  return {
    name: component.name,
    heading: heading?.ar
      ? t(heading, "ar").replace(/\n/g, " ")
      : variantOf(component, section).name,
  };
}

/** The open page's sections in order. Drag, or use the arrows. */
export function SectionList({
  sections,
  data,
  selected,
  onSelect,
  onMove,
  onToggle,
}: {
  sections: SiteSection[];
  data: SiteData;
  selected: number | null;
  onSelect: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onToggle: (index: number) => void;
}) {
  // A few pixels before a drag starts, so a click still selects.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  return (
    <DndContext
      id="site-sections"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) =>
        over && over.id !== active.id && onMove(Number(active.id), Number(over.id))
      }
    >
      <ol className="space-y-0.5">
        {sections.map((section, i) => (
          <Row
            key={i}
            index={i}
            last={i === sections.length - 1}
            section={section}
            data={data}
            selected={i === selected}
            onSelect={() => onSelect(i)}
            onMove={(to) => onMove(i, to)}
            onToggle={() => onToggle(i)}
          />
        ))}
      </ol>
    </DndContext>
  );
}

function Row({
  index,
  last,
  section,
  data,
  selected,
  onSelect,
  onMove,
  onToggle,
}: {
  index: number;
  last: boolean;
  section: SiteSection;
  data: SiteData;
  selected: boolean;
  onSelect: () => void;
  onMove: (to: number) => void;
  onToggle: () => void;
}) {
  const drag = useDraggable({ id: String(index) });
  const drop = useDroppable({ id: String(index) });
  const { name, heading } = sectionTitle(section);
  const component = getSiteComponent(section.component);
  const empty = !!component && isEmptySection(component, section, data);

  return (
    <li
      ref={drop.setNodeRef}
      className={cn(
        "rounded-lg",
        drop.isOver && !drag.isDragging && "shadow-[0_0_0_2px_hsl(var(--primary))]"
      )}
    >
      <div
        ref={drag.setNodeRef}
        className={cn(
          "flex items-center rounded-lg",
          selected
            ? "bg-primary text-primary-foreground"
            : "bg-card text-foreground hover:bg-muted",
          drag.isDragging && "relative z-10 shadow-md"
        )}
        style={
          drag.transform
            ? { transform: `translateY(${Math.round(drag.transform.y)}px)` }
            : undefined
        }
      >
        <span
          {...drag.listeners}
          aria-hidden
          className="flex h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center opacity-50"
        >
          <GripVertical className="size-4" />
        </span>
        <button
          type="button"
          aria-current={selected || undefined}
          onClick={onSelect}
          className={cn(
            "min-h-11 min-w-0 flex-1 rounded-lg py-1 text-start font-sans text-sm leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30",
            (section.hidden || empty) && "opacity-60"
          )}
        >
          <span className="flex items-center gap-1.5">
            <span className="truncate">{name}</span>
            {variesByScreen(section) && (
              <MonitorSmartphone
                role="img"
                aria-label={screenNote(section)}
                className="size-3.5 shrink-0 text-primary"
              >
                <title>{screenNote(section)}</title>
              </MonitorSmartphone>
            )}
            {section.dark && (
              <Moon
                role="img"
                aria-label="ألوان أو صور خاصة بالوضع الداكن"
                className="size-3.5 shrink-0 text-primary"
              >
                <title>ألوان أو صور خاصة بالوضع الداكن</title>
              </Moon>
            )}
          </span>
          <span className="block truncate text-xs opacity-75">
            {section.hidden ? "مخفي" : empty ? "لا توجد بيانات لعرضه" : heading}
          </span>
        </button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={index === 0}
          aria-label={`تقديم ${name}`}
          onClick={() => onMove(index - 1)}
        >
          <ArrowUp />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled={last}
          aria-label={`تأخير ${name}`}
          onClick={() => onMove(index + 1)}
        >
          <ArrowDown />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={section.hidden ? `إظهار ${name}` : `إخفاء ${name}`}
          onClick={onToggle}
        >
          {section.hidden ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </li>
  );
}
