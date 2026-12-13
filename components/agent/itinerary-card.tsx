"use client";

import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { PlaceCard } from "@/components/agent/place-card";
import { itineraryHref } from "@/components/milano/city-data";
import { sameStops, useGiro } from "@/components/milano/giro";
import { joinList } from "@/components/milano/preferences";
import type { Plan, Slot, Travel } from "@/components/milano/plan";
import { cn } from "@/lib/utils";

const button =
  "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-[transform,background-color] duration-150 select-none active:scale-[0.97] motion-reduce:transition-none";

const SLOT_LABEL: Record<Slot, string> = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

type ItineraryCardProps = {
  plan: Plan;
  /** Minimizes the chat and brings a place into focus on the map. */
  onViewOnMap: (placeId: string) => void;
  /** The visitor is going to the itinerary page, so the chat steps aside. */
  onViewItinerary: () => void;
};

/** "6.3 km · about 55 min", for a day or for the whole plan. */
function travelLabel({ km, minutes }: Travel): string {
  const distance = km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : `${km.toFixed(1)} km`;
  const time = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
  return `${distance} · about ${time}`;
}

/** What the plan follows, in a sentence: the interests, the days and the pace. */
function intro(plan: Plan): string {
  if (!plan.matched || plan.basedOn.length === 0) {
    return "Nothing on the map matched exactly, so I have chosen these highlights.";
  }
  const days = plan.days.length;
  const details = `${days} ${days === 1 ? "day" : "days"}, ${plan.pace}`;
  const basis = plan.fromProfile ? "your interests" : "what you asked for";
  return `I have chosen the following places based on ${basis}: ${joinList(plan.basedOn)} (${details}).`;
}

/**
 * Generative UI for the assistant's `create_itinerary` tool: a sentence on
 * what the plan follows, then every chosen place as a full card, in the order
 * it was chosen, day by day, with buttons to add them to the visitor's itinerary or to replace it.
 */
export function ItineraryCard({ plan, onViewOnMap, onViewItinerary }: ItineraryCardProps) {
  const giro = useGiro(plan.city);
  const planStops = plan.stops.map(({ stop }) => stop);
  // The plan is the visitor's itinerary once it holds exactly these places, and
  // part of it once they have all been added to what was there.
  const same = giro.ready && sameStops(giro.stops, planStops);
  const included = giro.ready && planStops.every((stop) => giro.has(stop.id));
  const own = giro.ready ? giro.stops.length : 0;
  const dayCount = plan.days.length;

  return (
    <div className="grid gap-3">
      <div>
        <p className="text-[13px] leading-[1.65] text-pretty text-foreground">{intro(plan)}</p>
        {plan.travel.km > 0 ? (
          <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
            Travel between stops: {travelLabel(plan.travel)}. Short hops on foot, the rest by public transport.
          </p>
        ) : null}
      </div>
      {plan.days.map((day, dayIndex) => {
        const before = plan.days.slice(0, dayIndex).reduce((total, earlier) => total + earlier.stops.length, 0);
        return (
          <section key={day.day} aria-label={`Day ${day.day}`} className="grid gap-3">
            {dayCount > 1 ? (
              <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Day {day.day}
                {day.travel.km > 0 ? <span className="font-medium normal-case"> · {travelLabel(day.travel)}</span> : null}
              </h3>
            ) : null}
            {day.stops.map(({ place, slot }, index) => (
              <PlaceCard
                key={place.id}
                place={place}
                onViewOnMap={onViewOnMap}
                step={{ number: before + index + 1, when: SLOT_LABEL[slot] }}
              />
            ))}
          </section>
        );
      })}
      <div className="flex flex-wrap gap-2">
        {included ? (
          <>
            <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-muted pr-4 pl-3.5 text-sm font-semibold text-foreground">
              <Check aria-hidden="true" className="size-4" />
              {same ? "This is your itinerary" : "Added to your itinerary"}
            </span>
            <Link
              href={itineraryHref(plan.city)}
              onClick={onViewItinerary}
              className="inline-flex h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-[transform,background-color] duration-150 select-none hover:bg-foreground/85 active:scale-[0.97] motion-reduce:transition-none"
            >
              View itinerary
            </Link>
          </>
        ) : (
          <>
            <button type="button" onClick={() => giro.addMany(planStops)} className={cn(button, "bg-foreground text-background hover:bg-foreground/85")}>
              <Plus aria-hidden="true" className="size-4" />
              Add to my itinerary
            </button>
            {own > 0 ? (
              <>
                <button type="button" onClick={() => giro.replaceAll(planStops)} className={cn(button, "border border-border bg-card text-foreground hover:bg-muted")}>
                  Replace my itinerary
                </button>
                <p className="w-full text-[11px] leading-snug text-muted-foreground">
                  Add keeps the {own} {own === 1 ? "place" : "places"} you saved and puts these after them. Replace swaps them for these, and
                  Precedente on the map brings them back.
                </p>
              </>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
