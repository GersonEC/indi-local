"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { creators, MAP_ID, type Creator, type Place, type Video } from "./milano";
import "./milano.css";

const eyebrow = "block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase";

function centerOf(places: Place[]) {
  const lat = places.reduce((sum, place) => sum + place.lat, 0) / places.length;
  const lng = places.reduce((sum, place) => sum + place.lng, 0) / places.length;
  return { lat, lng };
}

function mapSrc(focus: { lat: number; lng: number }, zoom: number) {
  const params = new URLSearchParams({ mid: MAP_ID, ll: `${focus.lat},${focus.lng}`, z: String(zoom) });
  return `https://www.google.com/maps/d/embed?${params}`;
}

export function MilanoLocals({ title, facts }: { title: string; facts: string | null }) {
  const [localId, setLocalId] = useState(creators[0].id);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const local = creators.find((item) => item.id === localId) ?? creators[0];
  const place = local.places.find((item) => item.id === placeId);

  return (
    <div className="mx-auto grid w-full max-w-[72rem] gap-8 px-5 pt-8 pb-12 md:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
      <div className="mil-in min-w-0">
        <span className={eyebrow}>Milano</span>
        <h1 className="mt-2 text-3xl leading-[1.18] font-semibold tracking-[-0.02em] text-balance">{title}</h1>
        {facts ? (
          <p className="mt-4 text-sm leading-normal text-pretty text-muted-foreground tabular-nums">{facts}</p>
        ) : null}
        <div role="group" aria-label="Local" className="mt-6 flex flex-wrap gap-2">
          {creators.map((item) => {
            const selected = item.id === local.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setLocalId(item.id);
                  setPlaceId(null);
                  setPlaying(null);
                }}
                className={cn(
                  "mil-press inline-flex h-11 cursor-pointer items-center gap-2 rounded-full pr-4 pl-1.5 text-sm font-semibold select-none",
                  selected ? "bg-foreground text-background" : "bg-muted text-foreground",
                )}
              >
                <Avatar local={item} size={32} />
                {item.name}
              </button>
            );
          })}
        </div>

        <div key={local.id} className="mil-fade mt-8">
          <div className="flex items-center gap-4">
            <Avatar local={local} size={64} />
            <div className="min-w-0">
              <h2 className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">{local.name}</h2>
              <p className="mt-0.5 text-sm leading-normal text-pretty text-muted-foreground">«{local.theme}»</p>
              <p className="mt-0.5 text-sm leading-normal text-muted-foreground tabular-nums">
                {local.videos.length} video · {local.places.length} posti
              </p>
            </div>
          </div>
          <Link
            href={`/milano/${local.id}`}
            className="mil-press mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-muted pr-3.5 pl-4 text-sm font-semibold select-none"
          >
            Il profilo di {local.name}
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>

          {local.videos.length ? (
            <ul
              aria-label={`Video di ${local.name}`}
              className="mil-rail -mx-5 mt-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3"
            >
              {local.videos.map((video) => (
                <li key={video.id} className="snap-start">
                  <VideoCard
                    video={video}
                    playing={playing === video.id}
                    onToggle={() => {
                      const next = playing === video.id ? null : video.id;
                      setPlaying(next);
                      if (next) setPlaceId(video.place.id);
                    }}
                    onEnded={() => setPlaying(null)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5 flex h-[17rem] flex-col items-center justify-center rounded-2xl bg-muted px-8 text-center">
              <p className="text-base leading-snug font-semibold text-balance">Ancora nessun video</p>
              <p className="mt-1.5 text-sm leading-normal text-pretty text-muted-foreground">
                {local.name} racconta i suoi posti a parole, per ora. I video arrivano qui appena li carica.
              </p>
            </div>
          )}

          <h3 className="mt-8 text-base leading-snug font-semibold text-balance">I posti di {local.name}</h3>
          <ul className="mt-4 border-t border-border">
            {local.places.map((item) => {
              const selected = item.id === place?.id;
              return (
                <li key={item.id} className="border-b border-border">
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPlaceId(selected ? null : item.id)}
                    className={cn(
                      "mil-row flex w-full cursor-pointer flex-col items-start rounded-md px-2 py-4 text-start select-none",
                      selected && "bg-muted",
                    )}
                  >
                    {item.tagline ? <span className={eyebrow}>{item.tagline}</span> : null}
                    <span className="mt-1.5 text-base leading-snug font-semibold text-pretty break-words">
                      {item.name}
                    </span>
                    <span className="mt-1.5 text-sm leading-normal text-pretty text-muted-foreground">
                      {item.body}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="min-w-0 max-md:order-first md:sticky md:top-24 md:self-start">
        <div className="mil-map h-[22rem] overflow-hidden rounded-3xl md:h-[calc(100dvh-8rem)]">
          <iframe
            title="La mappa INDI di Milano"
            src={place ? mapSrc(place, 16) : mapSrc(centerOf(local.places), 13)}
            className="block h-full w-full border-0 bg-muted"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}

function Avatar({ local, size }: { local: Creator; size: number }) {
  if (local.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={local.photo}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full font-semibold select-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.42),
        background: `oklch(0.86 0.07 ${local.hue})`,
        color: `oklch(0.36 0.09 ${local.hue})`,
      }}
    >
      {local.name[0]}
    </span>
  );
}

function VideoCard({
  video,
  playing,
  onToggle,
  onEnded,
}: {
  video: Video;
  playing: boolean;
  onToggle: () => void;
  onEnded: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const fill = bar.current;
    if (!el || !fill) return;
    fill.style.setProperty("transform", "scaleX(0)");
    if (!playing) {
      el.pause();
      el.currentTime = 0;
      return;
    }
    el.play().catch(() => {});
    let frame = 0;
    // Progress is written to the DOM directly so playback never re-renders React.
    function tick() {
      if (el!.duration) fill!.style.setProperty("transform", `scaleX(${Math.min(1, el!.currentTime / el!.duration)})`);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return (
    <button
      type="button"
      aria-pressed={playing}
      aria-label={`${playing ? "Ferma" : "Guarda"} il video su ${video.place.name}`}
      onClick={onToggle}
      className="mil-press relative block aspect-[9/16] w-[9.5rem] cursor-pointer overflow-hidden rounded-2xl bg-muted text-start select-none"
    >
      <video
        ref={ref}
        src={video.src}
        poster={video.poster}
        muted
        playsInline
        preload="none"
        onEnded={onEnded}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span className="pointer-events-none absolute inset-0 rounded-2xl outline outline-1 -outline-offset-1 outline-black/10" />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 to-transparent" />
      <span className="pointer-events-none absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm">
        {playing ? (
          <Pause aria-hidden="true" className="size-3.5 fill-current" strokeWidth={0} />
        ) : (
          <Play aria-hidden="true" className="ml-0.5 size-3.5 fill-current" strokeWidth={0} />
        )}
      </span>
      <span className="pointer-events-none absolute inset-x-0 bottom-0 px-3 pb-3">
        <span className="line-clamp-2 text-sm leading-snug font-semibold text-pretty text-white">{video.place.name}</span>
        <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-white/30">
          <span ref={bar} className="block h-full origin-left rounded-full bg-white" style={{ transform: "scaleX(0)" }} />
        </span>
      </span>
    </button>
  );
}
