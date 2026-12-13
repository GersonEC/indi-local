"use client";

import Link from "next/link";
import { Check, MapPin, Plus } from "lucide-react";
import { localOf, useGiro } from "@/components/milano/giro";
import { ITINERARY_HREF } from "@/components/milano/itinerary";
import type { Plan, Slot } from "@/components/milano/plan";
import { cn } from "@/lib/utils";

const SLOT_LABEL: Record<Slot, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

type ItineraryCardProps = {
  plan: Plan;
  /** Minimizes the chat and brings a place into focus on the map. */
  onViewOnMap: (placeId: string) => void;
  /** The visitor is going to the itinerary page, so the chat steps aside. */
  onViewItinerary: () => void;
};

/**
 * Generative UI for the assistant's `create_itinerary` tool: the proposed
 * stops, day by day, with one button to add them to the visitor's itinerary.
 * It stays compact: a place is a name, a time of day and who recommends it.
 */
export function ItineraryCard({ plan, onViewOnMap, onViewItinerary }: ItineraryCardProps) {
  const giro = useGiro();
  const added = giro.ready && plan.stops.every(({ stop }) => giro.has(stop.id));
  const dayCount = plan.days.length;

  return (
    <article className="overflow-hidden rounded-2xl border border-border/50 bg-card shadow-[var(--shadow-card)]">
      <header className="p-3 pb-2">
        <h3 className="text-sm leading-snug font-semibold text-foreground">
          Your itinerary · {dayCount} {dayCount === 1 ? "day" : "days"} · {plan.stops.length} stops
        </h3>
        <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
          {plan.basedOn.length > 0
            ? `Based on ${plan.fromProfile ? "your interests" : "what you asked for"}: ${plan.basedOn.join(", ")}`
            : "Nothing matched exactly, so these are highlights from the map."}
        </p>
      </header>
      <div className="grid gap-3 px-3 pb-1">
        {plan.days.map((day, dayIndex) => {
          const before = plan.days.slice(0, dayIndex).reduce((total, earlier) => total + earlier.stops.length, 0);
          return (
          <section key={day.day} aria-label={`Day ${day.day}`}>
            {dayCount > 1 ? (
              <h4 className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Day {day.day}</h4>
            ) : null}
            <ol className="grid gap-1">
              {day.stops.map(({ place, slot }, index) => {
                const number = before + index + 1;
                const local = localOf(place.localId);
                return (
                  <li key={place.id}>
                    <button
                      type="button"
                      onClick={() => onViewOnMap(place.id)}
                      aria-label={`View ${place.name} on the map`}
                      className="group flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 text-start transition-colors duration-150 hover:bg-muted motion-reduce:transition-none"
                    >
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                        {number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] leading-snug font-semibold text-foreground">{place.name}</span>
                        <span className="flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground">
                          {SLOT_LABEL[slot]}
                          <span
                            className="rounded-full px-1.5 py-px font-semibold"
                            style={{ background: local.tint, color: local.ink }}
                          >
                            {place.localName}
                          </span>
                        </span>
                      </span>
                      <MapPin aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2 p-3 pt-2.5">
        <button
          type="button"
          disabled={added}
          onClick={() => giro.addMany(plan.stops.map(({ stop }) => stop))}
          className={cn(
            "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full pr-4 pl-3.5 text-sm font-semibold transition-[transform,background-color] duration-150 select-none active:scale-[0.97] motion-reduce:transition-none",
            added
              ? "cursor-default bg-muted text-foreground active:scale-100"
              : "bg-foreground text-background hover:bg-foreground/85",
          )}
        >
          {added ? <Check aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
          {added ? "Added to your itinerary" : "Add to my itinerary"}
        </button>
        {added ? (
          <Link
            href={ITINERARY_HREF}
            onClick={onViewItinerary}
            className="inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-[transform,background-color] duration-150 select-none hover:bg-foreground/85 active:scale-[0.97] motion-reduce:transition-none"
          >
            View itinerary
          </Link>
        ) : null}
      </div>
    </article>
  );
}
