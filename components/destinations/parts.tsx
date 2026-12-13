"use client";

import { useEffect, useRef } from "react";
import { MapPin, Pause, Play } from "lucide-react";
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

/** A point's clip, played on tap like the Milano videos. */
export function PoiTile({
  poi,
  local,
  playing,
  onPlay,
  onOpenLocal,
  onShow,
  className,
}: {
  poi: Poi;
  local?: LocalProfile | null;
  playing: boolean;
  onPlay: () => void;
  onOpenLocal?: () => void;
  onShow?: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const src = videoOf(poi.id);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (playing) {
      el.play().catch(() => {});
      return;
    }
    el.pause();
    el.currentTime = 0;
  }, [playing]);

  return (
    <div className={cn("relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-muted", className)}>
      <button
        type="button"
        aria-pressed={playing}
        aria-label={`${playing ? "Ferma" : "Guarda"} il video su ${poi.name}`}
        onClick={onPlay}
        className="mil-press absolute inset-0 block cursor-pointer text-start select-none"
      >
        {src ? (
          <video
            ref={ref}
            src={src}
            poster={posterOf(poi.id)}
            muted
            playsInline
            loop
            preload="none"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <span className="pointer-events-none absolute inset-0 rounded-2xl outline outline-1 -outline-offset-1 outline-black/10" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 to-transparent" />
        <span className="pointer-events-none absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm">
          {playing ? (
            <Pause aria-hidden="true" className="size-3.5 fill-current" strokeWidth={0} />
          ) : (
            <Play aria-hidden="true" className="ml-0.5 size-3.5 fill-current" strokeWidth={0} />
          )}
        </span>
        <span className={cn("pointer-events-none absolute inset-x-0 bottom-0 pb-3 pl-3", onShow ? "pr-14" : "pr-3")}>
          <span className="block text-[11px] font-semibold tracking-[0.06em] text-white/75 uppercase">
            {poi.city}
            {videoIsApprox(poi.id) ? " · video della zona" : ""}
          </span>
          <span className="line-clamp-3 text-sm leading-snug font-semibold text-pretty text-white">{poi.name}</span>
        </span>
      </button>
      {onOpenLocal && local ? (
        <button
          type="button"
          aria-label={`Vedi tutto di ${local.name}`}
          onClick={onOpenLocal}
          className="mil-press absolute top-2 left-2 flex h-8 max-w-[calc(100%-3.5rem)] cursor-pointer items-center gap-1.5 rounded-full bg-background p-0.5 pr-2.5 text-xs font-semibold shadow-sm select-none before:absolute before:-inset-1.5"
        >
          <LocalAvatar local={local} size={28} />
          <span className="truncate">{local.name}</span>
        </button>
      ) : null}
      {onShow ? (
        <button
          type="button"
          aria-label={`Mostra ${poi.name} sulla mappa`}
          onClick={onShow}
          className="mil-add absolute right-2 bottom-2 grid size-10 cursor-pointer place-items-center rounded-full select-none"
        >
          <MapPin aria-hidden="true" className="size-5" strokeWidth={2.25} />
        </button>
      ) : null}
    </div>
  );
}
