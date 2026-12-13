"use client";

import { Route } from "lucide-react";
import { useEffect, useState } from "react";
import { ITINERARY_PROMPT } from "@/components/agent/suggestions";
import { interestLabels, joinList, type TripPreferences } from "@/components/milano/preferences";

type ItinerarySuggestionProps = {
  /** The visitor's saved planning details, from their onboarding portfolio. */
  preferences: () => Promise<TripPreferences | null>;
  /** Sends a message to the agent as the visitor. */
  onSuggest: (text: string) => void;
};

/**
 * Offers to plan a trip when the chat is empty. With saved interests it says
 * so, and one tap asks the agent for an itinerary built on them; without, it
 * offers a plain day in Milano.
 */
export function ItinerarySuggestion({ preferences, onSuggest }: ItinerarySuggestionProps) {
  // undefined while loading, null when the visitor saved nothing usable.
  const [saved, setSaved] = useState<TripPreferences | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    preferences().then((value) => {
      if (live) setSaved(value);
    });
    return () => {
      live = false;
    };
  }, [preferences]);

  if (saved === undefined) return null;

  const labels = saved ? interestLabels(saved.interests) : [];
  const detail = saved
    ? [saved.days ? `${saved.days}${saved.days === 4 ? "+" : ""} ${saved.days === 1 ? "day" : "days"}` : null, saved.pace]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div className="pointer-events-auto w-full max-w-sm animate-[fade-up_0.5s_cubic-bezier(0.22,1,0.36,1)_0.45s_both] rounded-2xl border border-border/60 bg-card p-3.5 shadow-[var(--shadow-card)]">
      <p className="flex items-start gap-2 text-[13px] leading-snug text-foreground">
        <Route aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <span>
          {saved ? (
            <>
              I can create an itinerary based on your interests: <strong className="font-semibold">{joinList(labels)}</strong>
              {detail ? ` (${detail})` : ""}.
            </>
          ) : (
            <>I can plan a day in Milano for you from the guides&rsquo; places. Tell me what you like, or let me pick.</>
          )}
        </span>
      </p>
      <button
        type="button"
        onClick={() =>
          onSuggest(saved ? ITINERARY_PROMPT : "Plan me a day in Milano.")
        }
        className="mt-2.5 inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-[transform,background-color] duration-150 select-none hover:bg-foreground/85 active:scale-[0.97] motion-reduce:transition-none"
      >
        {saved ? "Create my itinerary" : "Plan me a day"}
      </button>
    </div>
  );
}
