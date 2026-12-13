"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Sparkles } from "lucide-react";
import {
  TYPE_LABEL,
  destinationById,
  itineraryHref,
  languageList,
  localForPoi,
  localsOf,
  lookOf,
  poisOfLocal,
  priceLabel,
  profileHref,
  type Destination,
  type LocalProfile,
  type Poi,
} from "./catalog";
import { LocalAvatar, PoiTile } from "./parts";
import { PoiMap, type MapPadding, type PoiFocus, type PoiPin } from "./poi-map";
import "@/components/milano/milano.css";
import "./destinations.css";

const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg"];

function padding(width: number): MapPadding {
  if (width >= 768) return { topLeft: [40, 140], bottomRight: [480, 100] };
  return { topLeft: [16, 130], bottomRight: [16, 440] };
}

export function DestinationMap({ id }: { id: string }) {
  const destination = destinationById(id) as Destination;
  const router = useRouter();
  const locals = useMemo(() => localsOf(destination.id), [destination.id]);
  const look = lookOf(destination);
  const [localId, setLocalId] = useState<string | null>(null);
  const [focus, setFocus] = useState<PoiFocus | null>(null);
  const local = locals.find((item) => item.id === localId) ?? null;

  const pins = useMemo<PoiPin[]>(() => {
    const pois = local ? poisOfLocal(destination, local) : destination.pois;
    return pois.map((poi) => ({ poi, local: localForPoi(poi.id) }));
  }, [destination, local]);
  const frame = useMemo(
    () => (local ? { key: local.id, pois: poisOfLocal(destination, local) } : { key: "all" }),
    [destination, local],
  );

  const clearFocus = useCallback(() => setFocus(null), []);
  const openLocal = useCallback((href: string) => router.push(href), [router]);
  const show = useCallback((poi: Poi) => setFocus({ id: poi.id, token: Date.now() }), []);

  useEffect(() => {
    if (!localId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !document.querySelector(".leaflet-popup")) setLocalId(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [localId]);

  return (
    <div className="relative isolate h-[calc(100dvh-4rem-1px)] min-h-[36rem] w-full overflow-hidden sm:h-[calc(100dvh-5rem-1px)]">
      <PoiMap
        className="absolute inset-0"
        destination={destination}
        pins={pins}
        frame={frame}
        padding={padding}
        focus={focus}
        onClearFocus={clearFocus}
        onOpenLocal={openLocal}
      />

      <div className="mil-float mil-in absolute inset-x-3 top-3 z-10 rounded-3xl bg-background px-3 py-2 md:top-4 md:right-auto md:left-4 md:max-w-[calc(100%-32rem)]">
        <h1 className="sr-only">I locals di {destination.name}</h1>
        <div role="group" aria-label="Locals" className="mil-rail flex gap-1 py-1 max-md:-mx-3 max-md:overflow-x-auto max-md:px-3">
          {locals.map((item, i) => (
            <Sticker
              key={item.id}
              local={item}
              tint={look.tint}
              ink={look.ink}
              tilt={TILTS[i % TILTS.length]}
              selected={item.id === localId}
              onSelect={() => {
                setFocus(null);
                setLocalId(item.id === localId ? null : item.id);
              }}
            />
          ))}
        </div>
      </div>

      <aside
        aria-label={local ? `Cosa propone ${local.name}` : `I posti di ${destination.name}`}
        className="mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden rounded-3xl bg-card max-md:inset-x-3 max-md:bottom-20 max-md:h-[44%] md:top-4 md:right-4 md:bottom-24 md:w-[29rem]"
      >
        <div className="flex min-h-[4.75rem] items-center gap-3 border-b border-border p-4">
          {local ? (
            <>
              <button
                type="button"
                aria-label={`Torna a tutto ${destination.name}`}
                onClick={() => setLocalId(null)}
                className="mil-press -ml-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-muted"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
              </button>
              <LocalAvatar local={local} size={44} />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-semibold">{local.name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  {TYPE_LABEL[local.type]} · {local.city}
                </p>
              </div>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="flex shrink-0 -space-x-3">
                {locals.slice(0, 3).map((item) => (
                  <span key={item.id} className="rounded-full ring-2 ring-card">
                    <LocalAvatar local={item} size={36} />
                  </span>
                ))}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-semibold">{destination.name}</h2>
                <p className="truncate text-sm text-muted-foreground tabular-nums">
                  {locals.length} locals · {destination.pois.length} posti · {destination.cities.length} città
                </p>
              </div>
            </>
          )}
        </div>
        <div key={local?.id ?? "all"} className="mil-fade min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {local ? (
            <LocalPanel destination={destination} local={local} onShow={show} />
          ) : (
            <AllPanel destination={destination} onOpenLocal={setLocalId} onShow={show} />
          )}
        </div>
      </aside>

      <div className="mil-float absolute bottom-3 left-3 right-[4.75rem] z-10 mx-auto flex max-w-[52rem] items-center gap-3 rounded-full bg-foreground py-2 pr-2 pl-5 text-background md:right-[5.5rem] md:left-4 md:bottom-4">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          <span className="max-sm:hidden">Il tuo itinerario per {destination.name}, </span>
          <span className="sm:hidden">Il tuo itinerario, </span>
          giorno per giorno
        </span>
        <Link
          href={itineraryHref(destination)}
          className="mil-press mil-light inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-background pr-3 pl-4 text-sm font-semibold whitespace-nowrap text-foreground select-none"
        >
          Crea itinerario
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}

function Sticker({
  local,
  tint,
  ink,
  tilt,
  selected,
  onSelect,
}: {
  local: LocalProfile;
  tint: string;
  ink: string;
  tilt: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="mil-sticker flex w-[4.5rem] shrink-0 cursor-pointer flex-col items-center select-none"
    >
      <span className="mil-face rounded-full p-1" style={{ background: selected ? "var(--foreground)" : tint }}>
        <LocalAvatar local={local} size={56} />
      </span>
      <span className="-mt-2 rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: tint, color: ink, rotate: tilt }}>
        {local.name}
      </span>
    </button>
  );
}

function AllPanel({
  destination,
  onOpenLocal,
  onShow,
}: {
  destination: Destination;
  onOpenLocal: (id: string) => void;
  onShow: (poi: Poi) => void;
}) {
  const [playing, setPlaying] = useState<string | null>(null);
  const look = lookOf(destination);
  return (
    <div className="grid content-start gap-6">
      <div className="rounded-3xl p-5" style={{ background: look.tint, color: look.ink }}>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase">
          <Sparkles aria-hidden="true" className="size-3.5" />
          {destination.badge}
        </span>
        <p className="mt-2 text-base leading-snug font-semibold text-pretty">
          {destination.pois.length} posti in {destination.cities.length} città, scelti dai nostri locals. Ti preparo i giorni con quelli
          che fanno per te.
        </p>
        <Link
          href={itineraryHref(destination)}
          className="mil-press mil-dark mt-4 inline-flex h-11 items-center gap-1.5 rounded-full bg-foreground pr-3.5 pl-4 text-sm font-semibold text-background select-none"
        >
          Crea il mio itinerario
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {destination.cities.map((city) => {
        const pois = destination.pois.filter((poi) => poi.city === city);
        if (!pois.length) return null;
        return (
          <section key={city} aria-label={city}>
            <h3 className="text-base leading-snug font-semibold">
              {city} <span className="font-normal text-muted-foreground tabular-nums">· {pois.length}</span>
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-3">
              {pois.map((poi) => {
                const local = localForPoi(poi.id);
                return (
                  <li key={poi.id}>
                    <PoiTile
                      poi={poi}
                      local={local}
                      playing={playing === poi.id}
                      onPlay={() => setPlaying(playing === poi.id ? null : poi.id)}
                      onOpenLocal={local ? () => onOpenLocal(local.id) : undefined}
                      onShow={() => onShow(poi)}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function LocalPanel({ destination, local, onShow }: { destination: Destination; local: LocalProfile; onShow: (poi: Poi) => void }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const look = lookOf(destination);
  const pois = poisOfLocal(destination, local);
  return (
    <div className="grid content-start gap-6">
      <figure className="rounded-3xl p-5" style={{ background: look.tint, color: look.ink }}>
        <span className="block text-[11px] font-semibold tracking-[0.06em] uppercase">
          Parla {languageList(local.languages)}
        </span>
        <blockquote className="mt-2 text-base leading-snug font-semibold text-pretty">{local.bio}</blockquote>
      </figure>
      <div>
        <h3 className="text-base leading-snug font-semibold text-balance">I posti di {local.name}</h3>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {pois.map((poi) => (
            <li key={poi.id}>
              <PoiTile
                poi={poi}
                playing={playing === poi.id}
                onPlay={() => setPlaying(playing === poi.id ? null : poi.id)}
                onShow={() => onShow(poi)}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-semibold tabular-nums">
          {priceLabel(local)} · {local.meetDuration}
        </span>
        <Link
          href={profileHref(local)}
          className="mil-press mil-dark inline-flex h-11 items-center gap-1.5 rounded-full bg-foreground pr-3.5 pl-4 text-sm font-semibold text-background select-none"
        >
          Passa del tempo con {local.name}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}
