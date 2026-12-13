"use client";

import { MapPin, Play } from "lucide-react";
import type { Clip } from "@/components/milano/video-stage";
import { cn } from "@/lib/utils";
import { avatarOf, posterOf, videoIsApprox, videoOf, type LocalProfile, type Poi } from "./catalog";

export function LocalAvatar({ local, size, className }: { local: LocalProfile; size: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarOf(local)}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full bg-white object-cover outline outline-1 -outline-offset-1 outline-black/10", className)}
      style={{ width: size, height: size }}
    />
  );
}

function eyebrowOf(poi: Poi) {
  return `${poi.city}${videoIsApprox(poi.id) ? " · video della zona" : ""}`;
}

/** The points of `pois` that have a clip, ready for the video player. */
export function poiClips(
  pois: Poi[],
  { local, onOpenLocal, onShow }: { local?: (poi: Poi) => LocalProfile | null; onOpenLocal?: (local: LocalProfile) => void; onShow?: (poi: Poi) => void },
): Clip[] {
  return pois.flatMap((poi) => {
    const src = videoOf(poi.id);
    if (!src) return [];
    const who = local?.(poi);
    return [
      {
        id: poi.id,
        src,
        poster: posterOf(poi.id),
        title: poi.name,
        eyebrow: eyebrowOf(poi),
        badge: who ? <LocalChip local={who} onClick={onOpenLocal ? () => onOpenLocal(who) : undefined} /> : undefined,
        action: onShow ? <ShowButton poi={poi} onShow={() => onShow(poi)} /> : undefined,
      },
    ];
  });
}

/** A point's clip as a poster; a tap opens it in the video player. */
export function PoiTile({
  poi,
  local,
  onWatch,
  onOpenLocal,
  onShow,
  className,
}: {
  poi: Poi;
  local?: LocalProfile | null;
  onWatch: () => void;
  onOpenLocal?: () => void;
  onShow?: () => void;
  className?: string;
}) {
  const src = videoOf(poi.id);

  return (
    <div className={cn("relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-muted", className)}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Guarda il video su ${poi.name}`}
        disabled={!src}
        onClick={onWatch}
        className="mil-press group absolute inset-0 block cursor-pointer text-start select-none disabled:cursor-default"
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={posterOf(poi.id)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : null}
        <span className="pointer-events-none absolute inset-0 rounded-2xl outline outline-1 -outline-offset-1 outline-black/10" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 to-transparent" />
        {src ? (
          <span className="pointer-events-none absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-[scale] duration-150 ease-out group-hover:scale-110">
            <Play aria-hidden="true" className="ml-0.5 size-3.5 fill-current" strokeWidth={0} />
          </span>
        ) : null}
        <span className={cn("pointer-events-none absolute inset-x-0 bottom-0 pb-3 pl-3", onShow ? "pr-14" : "pr-3")}>
          <span className="block text-[11px] font-semibold tracking-[0.06em] text-white/75 uppercase">{eyebrowOf(poi)}</span>
          <span className="line-clamp-3 text-sm leading-snug font-semibold text-pretty text-white">{poi.name}</span>
        </span>
      </button>
      {onOpenLocal && local ? (
        <div className="absolute top-2 left-2 max-w-[calc(100%-3.5rem)]">
          <LocalChip local={local} onClick={onOpenLocal} small />
        </div>
      ) : null}
      {onShow ? (
        <div className="absolute right-2 bottom-2">
          <ShowButton poi={poi} onShow={onShow} />
        </div>
      ) : null}
    </div>
  );
}

function LocalChip({ local, onClick, small }: { local: LocalProfile; onClick?: () => void; small?: boolean }) {
  const className = cn(
    "flex max-w-full items-center gap-1.5 rounded-full bg-background p-0.5 font-semibold text-foreground shadow-sm select-none",
    small ? "h-8 pr-2.5 text-xs" : "h-10 pr-3.5 text-sm",
  );
  const body = (
    <>
      <LocalAvatar local={local} size={small ? 28 : 36} />
      <span className="truncate">{local.name}</span>
    </>
  );
  if (!onClick) return <span className={className}>{body}</span>;
  return (
    <button
      type="button"
      aria-label={`Vedi tutto di ${local.name}`}
      onClick={onClick}
      className={cn(className, "mil-press relative cursor-pointer before:absolute before:-inset-1.5")}
    >
      {body}
    </button>
  );
}

function ShowButton({ poi, onShow }: { poi: Poi; onShow: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Mostra ${poi.name} sulla mappa`}
      onClick={onShow}
      className="mil-add grid size-10 cursor-pointer place-items-center rounded-full select-none"
    >
      <MapPin aria-hidden="true" className="size-5" strokeWidth={2.25} />
    </button>
  );
}
