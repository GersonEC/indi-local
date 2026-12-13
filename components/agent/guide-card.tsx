"use client";

import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { cityData } from "@/components/milano/city-data";
import { localOf } from "@/components/milano/giro";
import type { GuideHit } from "@/components/milano/search";

type GuideCardProps = {
  guide: GuideHit;
  /** Minimizes the chat and opens the guide's places on the map. */
  onShowGuide: (guideId: string) => void;
};

/**
 * The details of one guide for the assistant's `search_guides` tool, shown when
 * the visitor picks that guide in the guide list: who the local behind the
 * profile page is, a link to it, and a way to see their places on the map.
 */
export function GuideCard({ guide, onShowGuide }: GuideCardProps) {
  const local = localOf(guide.id);

  return (
    <article className="overflow-hidden rounded-2xl border border-border/50 bg-card shadow-[var(--shadow-card)]">
      <div className="flex items-start gap-3 p-3">
        {guide.photo ? (
          <Image
            src={guide.photo}
            alt=""
            width={52}
            height={52}
            sizes="52px"
            className="size-[52px] shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
          />
        ) : (
          <span
            aria-hidden="true"
            className="grid size-[52px] shrink-0 place-items-center rounded-full text-lg font-semibold"
            style={{ background: local.tint, color: local.ink }}
          >
            {guide.name[0]}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 text-sm leading-snug font-semibold text-foreground">
            {guide.name}
            {guide.verified ? <BadgeCheck aria-label="Verified" className="size-4 shrink-0 text-foreground/70" /> : null}
          </h3>
          <span
            className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{ background: local.tint, color: local.ink }}
          >
            {guide.theme}
          </span>
          <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
            {guide.rating !== null ? (
              <>
                <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
                  <Star aria-hidden="true" className="size-3 fill-current" />
                  {guide.rating.toFixed(1)}
                </span>{" "}
                ({guide.reviews}) ·{" "}
              </>
            ) : (
              "No rating yet · "
            )}
            {guide.area}
            {guide.years ? ` · ${guide.years} yrs in ${cityData(guide.city)?.name ?? ""}` : null}
          </p>
        </div>
      </div>
      <p className="line-clamp-3 px-3 text-[13px] leading-[1.55] text-pretty text-foreground/90">{guide.bio}</p>
      <p className="px-3 pt-1.5 text-[11px] text-muted-foreground">{guide.price}</p>
      <div className="flex flex-wrap gap-2 p-3 pt-2.5">
        <button
          type="button"
          onClick={() => onShowGuide(guide.id)}
          aria-label={`Show ${guide.name}'s ${guide.places} places on the map`}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-foreground pr-4 pl-3.5 text-sm font-semibold text-background transition-[transform,background-color] duration-150 select-none hover:bg-foreground/85 active:scale-[0.97] motion-reduce:transition-none"
        >
          <MapPin aria-hidden="true" className="size-4" />
          Show on map
        </button>
        <Link
          href={`/cities/${guide.city}/${guide.id}`}
          target="_blank"
          rel="noopener"
          className="inline-flex h-10 items-center rounded-full bg-muted px-4 text-sm font-semibold text-foreground transition-[transform,background-color] duration-150 select-none hover:bg-muted/70 active:scale-[0.97] motion-reduce:transition-none"
        >
          View profile
        </Link>
      </div>
    </article>
  );
}
