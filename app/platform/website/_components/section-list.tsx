"use client";

import { Eye, EyeOff, MonitorSmartphone, Moon } from "lucide-react";
import { SCREEN_NAMES, variesByScreen } from "@/lib/website/screens";
import { fullConfig, isEmptySection, variantOf } from "@/components/website/define";
import { getSiteComponent } from "@/components/website/registry";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { t, type L10n, type SiteData, type SiteSection } from "@/lib/website/types";
import { DragHandle, SortableItem, SortableList, type Drag } from "./sortable";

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

/** The open page's sections in order; drag one to move it. */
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
  return (
    <ol className="space-y-0.5">
      <SortableList
        count={sections.length}
        nameOf={(i) => sectionTitle(sections[i]).name}
        onMove={onMove}
      >
        {sections.map((section, i) => (
          <SortableItem key={i} index={i}>
            {(drag) => (
              <Row
                drag={drag}
                section={section}
                data={data}
                selected={i === selected}
                onSelect={() => onSelect(i)}
                onToggle={() => onToggle(i)}
              />
            )}
          </SortableItem>
        ))}
      </SortableList>
    </ol>
  );
}

function Row({
  drag,
  section,
  data,
  selected,
  onSelect,
  onToggle,
}: {
  drag: Drag;
  section: SiteSection;
  data: SiteData;
  selected: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const { name, heading } = sectionTitle(section);
  const component = getSiteComponent(section.component);
  const empty = !!component && isEmptySection(component, section, data);

  return (
    <li ref={drag.ref} style={drag.style} className="rounded-lg">
      <div
        className={cn(
          "flex items-center rounded-lg",
          selected
            ? "bg-primary text-primary-foreground"
            : "bg-card text-foreground hover:bg-muted",
          drag.dragging && "shadow-md"
        )}
      >
        <DragHandle
          handle={drag.handle}
          label={name}
          className={cn(
            "h-11",
            selected && "text-current opacity-70 hover:bg-transparent hover:text-current"
          )}
        />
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
          aria-label={section.hidden ? `إظهار ${name}` : `إخفاء ${name}`}
          onClick={onToggle}
        >
          {section.hidden ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </li>
  );
}
