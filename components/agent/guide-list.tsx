"use client";

import { useState } from "react";
import Image from "next/image";
import { Star } from "lucide-react";
import { GuideCard } from "@/components/agent/guide-card";
import { localOf } from "@/components/milano/giro";
import type { GuideHit } from "@/components/milano/search";
import { cn } from "@/lib/utils";

/** The chat shows at most this many guides, to keep the transcript short. */
const MAX_GUIDES = 5;

type GuideListProps = {
  guides: GuideHit[];
  onShowGuide: (guideId: string) => void;
};

/**
 * Generative UI for the assistant's `search_guides` tool, kept small: one
 * bubble per guide and a note on how many are shown. The full card, with the
 * bio, price and the buttons, opens only for the guide the visitor picks.
 */
export function GuideList({ guides, onShowGuide }: GuideListProps) {
  const shown = guides.slice(0, MAX_GUIDES);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = shown.find((guide) => guide.id === openId) ?? null;

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <p className="text-[13px] leading-[1.55] text-muted-foreground">
        {shown.length > 1 ? `Showing the top ${shown.length}.` : "Showing 1 guide."} Click a guide to know more.
      </p>
      <ul className="flex flex-wrap gap-2">
        {shown.map((guide) => {
          const local = localOf(guide.id);
          const selected = guide.id === openId;
          return (
            <li key={guide.id}>
              <button
                type="button"
                aria-pressed={selected}
                aria-expanded={selected}
                onClick={() => setOpenId(selected ? null : guide.id)}
                className={cn(
                  "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-[13px] font-semibold transition-[transform,background-color,color] duration-150 select-none active:scale-[0.97] motion-reduce:transition-none",
                  selected
                    ? "border-foreground bg-foreground text-background"
                    : "border-border/60 bg-card text-foreground hover:bg-muted",
                )}
              >
                {guide.photo ? (
                  <Image
                    src={guide.photo}
                    alt=""
                    width={34}
                    height={34}
                    sizes="34px"
                    className="size-[34px] shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="grid size-[34px] shrink-0 place-items-center rounded-full text-sm font-semibold"
                    style={{ background: local.tint, color: local.ink }}
                  >
                    {guide.name[0]}
                  </span>
                )}
                {guide.name}
                {guide.rating !== null ? (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums opacity-80">
                    <Star aria-hidden="true" className="size-3 fill-current" />
                    {guide.rating.toFixed(1)}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
      {open ? (
        <div key={open.id} className="animate-[fade-up_0.25s_cubic-bezier(0.22,1,0.36,1)]">
          <GuideCard guide={open} onShowGuide={onShowGuide} />
        </div>
      ) : null}
    </div>
  );
}
