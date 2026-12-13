"use client";

import type { WheelEvent } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CATEGORIES, type CategoryId } from "./filters";

/**
 * A row of filters for the places on the map. Choosing several shows the
 * places in any of them. Each chip says how many places it has in the guide
 * being looked at, and one with none is left out of reach.
 */
export function CategoryFilters({
  options,
  chosen,
  counts,
  shown,
  onToggle,
  onClear,
}: {
  /** The categories the city has places in. */
  options: readonly CategoryId[];
  chosen: CategoryId[];
  counts: Record<CategoryId, number>;
  /** How many places the map shows with the filters on. */
  shown: number;
  onToggle: (id: CategoryId) => void;
  onClear: () => void;
}) {
  function handleWheel(event: WheelEvent<HTMLUListElement>) {
    // A mouse wheel only goes up and down, so turn it into sideways motion.
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
  }

  return (
    <div className="mt-1 flex items-center gap-2 border-t border-border pt-2 max-md:pt-1.5">
      <ul
        aria-label="Filtra i posti"
        onWheel={handleWheel}
        // The padding leaves room for the chips' taller hit areas, which the scroll box would otherwise clip.
        className="mil-rail mil-rail-quiet -my-1.5 flex min-w-0 flex-1 gap-1.5 overflow-x-auto overscroll-x-contain py-1.5"
      >
        {CATEGORIES.filter(({ id }) => options.includes(id)).map(({ id, label }) => {
          const on = chosen.includes(id);
          const empty = counts[id] === 0 && !on;
          return (
            <li key={id} className="shrink-0">
              <button
                type="button"
                aria-pressed={on}
                disabled={empty}
                onClick={() => onToggle(id)}
                className={cn(
                  "mil-press relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap select-none before:absolute before:-inset-y-1 disabled:cursor-default disabled:opacity-40 max-md:h-8 max-md:gap-1 max-md:px-3 max-md:text-[13px] max-md:before:-inset-y-1.5",
                  on ? "bg-foreground text-background" : "bg-muted text-foreground hover:bg-muted/70",
                )}
              >
                {label}
                <span className={cn("text-xs tabular-nums", on ? "opacity-70" : "text-muted-foreground")}>{counts[id]}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {chosen.length > 0 ? (
        <button
          type="button"
          onClick={onClear}
          aria-label={`${shown} posti, togli i filtri`}
          className="mil-press relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-border px-3 text-sm font-medium whitespace-nowrap select-none before:absolute before:-inset-y-1 max-md:h-8 max-md:text-[13px] max-md:before:-inset-y-1.5"
        >
          <X aria-hidden="true" className="size-3.5" />
          <span className="tabular-nums">{shown}</span> posti
        </button>
      ) : null}
    </div>
  );
}
