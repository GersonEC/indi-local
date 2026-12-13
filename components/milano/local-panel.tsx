"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Play, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { profileHref } from "./city-data";
import { percorsoStops, stopOf, type Giro } from "./giro";
import type { Creator, Place, Video } from "./milano";
import { LEVELS, fromPrice, profileById } from "./profiles";
import { VideoStage, type Clip } from "./video-stage";

/** Everyone's videos dealt out in turns, so no one local fills the top of the grid. */
function mixOf(creators: Creator[]): { local: Creator; video: Video }[] {
  return Array.from({ length: Math.max(0, ...creators.map((c) => c.videos.length)) }, (_, i) =>
    creators.flatMap((local) => (local.videos[i] ? [{ local, video: local.videos[i] }] : [])),
  ).flat();
}

function clipOf(video: Video, local: Creator, giro: Giro, onOpenLocal?: () => void): Clip {
  return {
    id: video.id,
    src: video.src,
    poster: video.poster,
    title: video.place.name,
    eyebrow: video.approx ? "Video della zona" : undefined,
    badge: <LocalChip local={local} onClick={onOpenLocal} />,
    action: <AddButton local={local} place={video.place} giro={giro} />,
  };
}

export function AllPanel({ creators, giro, onOpen }: { creators: Creator[]; giro: Giro; onOpen: (id: string) => void }) {
  const [watching, setWatching] = useState<string | null>(null);
  const mix = useMemo(() => mixOf(creators), [creators]);
  const silent = useMemo(() => creators.filter((c) => !c.videos.length), [creators]);
  const openLocal = (id: string) => {
    setWatching(null);
    onOpen(id);
  };
  return (
    <div className="grid content-start gap-6">
      <ul aria-label="Video dei locals" className="grid grid-cols-2 gap-3">
        {mix.map(({ local, video }) => (
          <li key={video.id}>
            <VideoTile video={video} local={local} giro={giro} onWatch={() => setWatching(video.id)} onOpenLocal={() => onOpen(local.id)} />
          </li>
        ))}
      </ul>
      {watching ? (
        <VideoStage
          clips={mix.map(({ local, video }) => clipOf(video, local, giro, () => openLocal(local.id)))}
          current={watching}
          onChange={setWatching}
        />
      ) : null}
      {silent.map((local) => (
        <section key={local.id} aria-label={`I posti di ${local.name}`} className="rounded-3xl border border-border p-4">
          <div className="flex items-center gap-3">
            <Avatar local={local} size={40} />
            <div className="min-w-0 flex-1">
              <h3 className="text-base leading-snug font-semibold">{local.name}</h3>
              <p className="truncate text-sm text-muted-foreground">«{local.theme}» · ancora senza video</p>
            </div>
            <button
              type="button"
              onClick={() => onOpen(local.id)}
              className="mil-press inline-flex h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-muted pr-3 pl-4 text-sm font-semibold select-none"
            >
              Apri
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div className="mt-3">
            <PlaceChips local={local} giro={giro} />
          </div>
        </section>
      ))}
    </div>
  );
}

/** `size` in pixels; a parent can set `--avatar-size` to override it, say on a small screen. */
export function Avatar({ local, size }: { local: Creator; size: number }) {
  const side = `var(--avatar-size, ${size}px)`;
  if (local.photo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={local.photo}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
        style={{ width: side, height: side }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full font-semibold select-none"
      style={{ width: side, height: side, fontSize: `calc(${side} * 0.42)`, background: local.tint, color: local.ink }}
    >
      {local.name[0]}
    </span>
  );
}

export function LocalPanel({ local, giro }: { local: Creator; giro: Giro }) {
  const [watching, setWatching] = useState<string | null>(null);
  return (
    <div className="grid content-start gap-6">
      {local.videos.length ? (
        <ul aria-label={`Video di ${local.name}`} className="grid grid-cols-2 gap-3">
          {local.videos.map((video) => (
            <li key={video.id}>
              <VideoTile video={video} local={local} giro={giro} onWatch={() => setWatching(video.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <div>
          <p className="text-sm leading-normal text-pretty text-muted-foreground">
            {local.name} non ha ancora video. I suoi posti, da aggiungere all’itinerario:
          </p>
          <div className="mt-3">
            <PlaceChips local={local} giro={giro} />
          </div>
        </div>
      )}
      <Secret local={local} />
      <Percorsi local={local} giro={giro} />
      <ProfileLink local={local} />
      {watching ? (
        <VideoStage
          clips={local.videos.map((video) => clipOf(video, local, giro, undefined))}
          current={watching}
          onChange={setWatching}
        />
      ) : null}
    </div>
  );
}

function VideoTile({
  video,
  local,
  giro,
  onWatch,
  onOpenLocal,
}: {
  video: Video;
  local: Creator;
  giro: Giro;
  onWatch: () => void;
  onOpenLocal?: () => void;
}) {
  return (
    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-muted">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Guarda il video su ${video.place.name}`}
        onClick={onWatch}
        className="mil-press group absolute inset-0 block cursor-pointer text-start select-none"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={video.poster} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span className="pointer-events-none absolute inset-0 rounded-2xl outline outline-1 -outline-offset-1 outline-black/10" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 to-transparent" />
        <span className="pointer-events-none absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-[scale] duration-150 ease-out group-hover:scale-110">
          <Play aria-hidden="true" className="ml-0.5 size-3.5 fill-current" strokeWidth={0} />
        </span>
        <span className="pointer-events-none absolute inset-x-0 bottom-0 pr-14 pb-3 pl-3">
          <span className="line-clamp-3 text-sm leading-snug font-semibold text-pretty text-white">{video.place.name}</span>
        </span>
      </button>
      {onOpenLocal ? (
        <div className="absolute top-2 left-2 max-w-[calc(100%-3.5rem)]">
          <LocalChip local={local} onClick={onOpenLocal} small />
        </div>
      ) : null}
      <div className="absolute right-2 bottom-2">
        <AddButton local={local} place={video.place} giro={giro} />
      </div>
    </div>
  );
}

function LocalChip({ local, onClick, small }: { local: Creator; onClick?: () => void; small?: boolean }) {
  const className = cn(
    "flex max-w-full items-center gap-1.5 rounded-full p-0.5 font-semibold shadow-sm select-none",
    small ? "h-8 pr-2.5 text-xs" : "h-10 pr-3.5 text-sm",
  );
  const body = (
    <>
      <Avatar local={local} size={small ? 28 : 36} />
      <span className="truncate">{local.name}</span>
    </>
  );
  if (!onClick) {
    return (
      <span className={className} style={{ background: local.tint, color: local.ink }}>
        {body}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={`Vedi tutto di ${local.name}`}
      onClick={onClick}
      className={cn(className, "mil-press relative cursor-pointer before:absolute before:-inset-1.5")}
      style={{ background: local.tint, color: local.ink }}
    >
      {body}
    </button>
  );
}

function AddButton({ local, place, giro }: { local: Creator; place: Place; giro: Giro }) {
  const added = giro.has(place.id);
  return (
    <button
      type="button"
      aria-pressed={added}
      aria-label={added ? `Togli ${place.name} dall’itinerario` : `Aggiungi ${place.name} all’itinerario`}
      onClick={() => giro.toggle(stopOf(local.id, place))}
      className="mil-add relative grid size-10 cursor-pointer place-items-center rounded-full select-none before:absolute before:-inset-0.5"
      style={added ? { background: local.tint, color: local.ink } : undefined}
    >
      {added ? <Check aria-hidden="true" className="size-5" strokeWidth={2.5} /> : <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />}
    </button>
  );
}

function PlaceChips({ local, giro }: { local: Creator; giro: Giro }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {local.places.map((place) => {
        const added = giro.has(place.id);
        return (
          <li key={place.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={added}
              onClick={() => giro.toggle(stopOf(local.id, place))}
              className={cn(
                "mil-press inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full py-2 pr-4 pl-3 text-start text-sm leading-snug font-semibold select-none",
                !added && "bg-muted",
              )}
              style={added ? { background: local.tint, color: local.ink } : undefined}
            >
              {added ? <Check aria-hidden="true" className="size-4 shrink-0" /> : <Plus aria-hidden="true" className="size-4 shrink-0" />}
              <span className="min-w-0 break-words">{place.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Secret({ local }: { local: Creator }) {
  const p = profileById(local.id);
  if (!p?.secret) return null;
  return (
    <figure className="rounded-3xl p-5" style={{ background: local.tint, color: local.ink }}>
      <span className="block text-[11px] font-semibold tracking-[0.06em] uppercase">Il segreto di {p.name}</span>
      <blockquote className="mt-2 text-base leading-snug font-semibold text-pretty">«{p.secret}»</blockquote>
    </figure>
  );
}

function Percorsi({ local, giro }: { local: Creator; giro: Giro }) {
  const p = profileById(local.id);
  if (!p || !LEVELS.some((level) => p.levels[level.id])) return null;
  return (
    <div>
      <h3 className="text-base leading-snug font-semibold text-balance">I percorsi di {p.name}</h3>
      <p className="mt-0.5 text-sm leading-normal text-pretty text-muted-foreground">Un tocco e finiscono tutti nel tuo itinerario.</p>
      <ul className="mt-3 grid gap-2">
        {LEVELS.map((level) => {
          const lvl = p.levels[level.id];
          if (!lvl) return null;
          const stops = percorsoStops(local.id, level.id);
          const all = stops.every((s) => giro.has(s.id));
          return (
            <li key={level.id}>
              <button
                type="button"
                aria-pressed={all}
                onClick={() => (all ? stops.forEach((s) => giro.remove(s.id)) : giro.addMany(stops))}
                className={cn(
                  "mil-press grid min-h-11 w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-3.5 py-2.5 text-start select-none",
                  all ? "bg-foreground text-background" : "bg-muted",
                )}
              >
                <span aria-hidden="true" className="flex gap-0.5">
                  {[1, 2, 3].map((d) => (
                    <span key={d} className={cn("size-1.5 rounded-full bg-current", d > level.dots && "opacity-25")} />
                  ))}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-semibold">{level.label}</span>
                  <span className="block text-sm leading-snug opacity-70 tabular-nums">
                    {stops.length} tappe · {lvl.length}
                  </span>
                </span>
                {all ? <Check aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ProfileLink({ local }: { local: Creator }) {
  const p = profileById(local.id);
  if (!p) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-sm font-semibold tabular-nums">{fromPrice(p)}</span>
      <Link
        href={profileHref(local)}
        className="mil-press mil-dark inline-flex h-11 items-center gap-1.5 rounded-full bg-foreground pr-3.5 pl-4 text-sm font-semibold text-background select-none"
      >
        Passa del tempo con {p.name}
        <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}
