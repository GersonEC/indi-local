"use client";

import type { WheelEvent } from "react";
import type { Suggestion } from "@/components/agent/suggestions";

type SuggestionChipsProps = {
  suggestions: Suggestion[];
  disabled?: boolean;
  onPick: (prompt: string) => void;
};

/**
 * A single row of quick suggestions above the composer. It scrolls sideways,
 * with the mouse wheel too, and fades at the edges to show there is more.
 */
export function SuggestionChips({ suggestions, disabled = false, onPick }: SuggestionChipsProps) {
  function handleWheel(event: WheelEvent<HTMLUListElement>) {
    // A mouse wheel only scrolls up and down, so turn it into sideways motion.
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY;
  }

  return (
    <ul
      aria-label="Suggestions"
      onWheel={handleWheel}
      className="flex shrink-0 snap-x gap-2 overflow-x-auto overscroll-x-contain border-t border-border bg-background px-3 py-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{
        maskImage: "linear-gradient(to right, transparent 0, #000 0.75rem, #000 calc(100% - 1.5rem), transparent 100%)",
      }}
    >
      {suggestions.map((suggestion) => (
        <li key={suggestion.id} className="shrink-0 snap-start">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(suggestion.prompt)}
            className="inline-flex h-9 cursor-pointer items-center rounded-full border border-border bg-card px-3.5 text-[13px] font-medium whitespace-nowrap text-foreground transition-[transform,background-color] duration-150 select-none hover:bg-muted active:scale-[0.97] disabled:cursor-default disabled:opacity-50 disabled:active:scale-100 motion-reduce:transition-none"
          >
            {suggestion.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
