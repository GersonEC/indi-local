"use client";

import Image from "next/image";
import { MapPin } from "lucide-react";
import { localOf } from "@/components/milano/giro";
import type { PlaceHit } from "@/components/milano/search";

type PlaceCardProps = {
  place: PlaceHit;
  /** Minimizes the chat and brings the place into focus on the map. */
  onViewOnMap: (placeId: string) => void;
  /** Where the place falls in an itinerary: its number and when in the day. */
  step?: { number: number; when: string };
};

/**
 * Generative UI for the assistant's `search_places` tool: one place from the
 * /milano map, with the local who recommends it and a way to find it on the map.
 */
export function PlaceCard({ place, onViewOnMap, step }: PlaceCardProps) {
  const local = localOf(place.localId);

  return (
    <article className="overflow-hidden rounded-2xl border border-border/50 bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3 p-3">
        {place.poster ? (
          <Image
            src={place.poster}
            alt=""
            width={56}
            height={72}
            sizes="56px"
            className="h-[72px] w-14 shrink-0 rounded-xl object-cover outline outline-1 -outline-offset-1 outline-black/10"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid h-[72px] w-14 shrink-0 place-items-center rounded-xl"
            style={{ background: local.tint, color: local.ink }}
          >
            <MapPin className="size-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          {step ? (
            <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <span className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] text-background tabular-nums">
                {step.number}
              </span>
              {step.when}
            </p>
          ) : null}
          <span
            className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{ background: local.tint, color: local.ink }}
          >
            {place.localName} · {place.theme}
          </span>
          <h3 className="mt-1.5 text-sm leading-snug font-semibold text-foreground text-balance">
            {place.name}
          </h3>
          {place.tagline ? (
            <p className="mt-0.5 text-[11px] leading-snug font-medium tracking-wide text-muted-foreground">
              {place.tagline}
            </p>
          ) : null}
        </div>
      </div>
      <p className="px-3 text-[13px] leading-[1.55] text-pretty text-foreground/90">{place.body}</p>
      <div className="p-3 pt-2.5">
        <button
          type="button"
          onClick={() => onViewOnMap(place.id)}
          aria-label={`View ${place.name} on the map`}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-foreground pr-4 pl-3.5 text-sm font-semibold text-background transition-[transform,background-color] duration-150 select-none hover:bg-foreground/85 active:scale-[0.97] motion-reduce:transition-none"
        >
          <MapPin aria-hidden="true" className="size-4" />
          View on map
        </button>
      </div>
    </article>
  );
}
