"use client";

import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Tabs over panels rendered on the server. Every panel stays in the HTML (the
 * inactive ones are `hidden`), so search engines read all of the content.
 */
export function Switcher({
  tabs,
  panels,
  label,
  className,
  listClassName,
  tabClassName,
  activeClassName,
  inactiveClassName,
  panelClassName,
}: {
  tabs: ReactNode[];
  panels: ReactNode[];
  /** Accessible name of the tab list. */
  label: string;
  className?: string;
  listClassName?: string;
  tabClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  panelClassName?: string;
}) {
  const id = useId();
  const [active, setActive] = useState(0);
  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className={listClassName}>
        {tabs.map((tab, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.preventDefault();
              const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
              const step = (e.key === "ArrowRight") !== rtl ? 1 : -1;
              const next = (active + step + tabs.length) % tabs.length;
              setActive(next);
              document.getElementById(`${id}-tab-${next}`)?.focus();
            }}
            className={cn(tabClassName, i === active ? activeClassName : inactiveClassName)}
          >
            {tab}
          </button>
        ))}
      </div>
      {panels.map((panel, i) => (
        <div
          key={i}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
          className={panelClassName}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}

/**
 * Filter chips over items rendered on the server. Items outside the chosen
 * group are `hidden`, not removed.
 */
export function Filter({
  options,
  items,
  allLabel,
  label,
  listClassName,
  chipClassName,
  activeClassName,
  inactiveClassName,
  gridClassName,
}: {
  options: { key: string; label: string; count?: number }[];
  items: { group: string | null; node: ReactNode }[];
  allLabel: string;
  label: string;
  listClassName?: string;
  chipClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  gridClassName?: string;
}) {
  const [group, setGroup] = useState<string | null>(null);
  const chips = [{ key: null as string | null, label: allLabel }, ...options];
  return (
    <>
      {options.length > 1 && (
        <div role="group" aria-label={label} className={listClassName}>
          {chips.map((chip) => (
            <button
              key={chip.key ?? "all"}
              type="button"
              aria-pressed={group === chip.key}
              onClick={() => setGroup(chip.key)}
              className={cn(
                chipClassName,
                group === chip.key ? activeClassName : inactiveClassName
              )}
            >
              {chip.label}
              {"count" in chip && chip.count != null && (
                <span className="ms-1.5 tabular-nums opacity-60">{chip.count}</span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className={gridClassName}>
        {items.map((item, i) => (
          <div key={i} className={group !== null && item.group !== group ? "hidden" : "contents"}>
            {item.node}
          </div>
        ))}
      </div>
    </>
  );
}
