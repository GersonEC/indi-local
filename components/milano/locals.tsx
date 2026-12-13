"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, X } from "lucide-react";
import { useSavedProfile } from "@/components/onboarding/saved";
import { cn } from "@/lib/utils";
import { useMapRequest } from "./assistant";
import { CityMap, type MapFocus, type MapPadding, type Pin } from "./city-map";
import { localOf, stopOf, useGiro, type Giro, type Stop } from "./giro";
import { ITINERARY_HREF } from "./itinerary";
import { AllPanel, Avatar, LocalPanel } from "./local-panel";
import { creators, type Creator } from "./milano";
import "./milano.css";

const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg"];

const ALL: Stop[] = creators.flatMap((c) => c.places.map((place) => stopOf(c.id, place)));

const STOP_BY_ID = new Map(ALL.map((stop) => [stop.id, stop]));

const CITY: Stop[] = ALL.filter((s) => Math.abs(s.lat - 45.4642) < 0.08 && Math.abs(s.lng - 9.19) < 0.12);

function padding(width: number): MapPadding {
  if (width >= 768) return { topLeft: [40, 140], bottomRight: [440, 100] };
  return { topLeft: [16, 130], bottomRight: [16, 440] };
}

export function MilanoLocals({ city }: { city: string }) {
  const isLocal = useSavedProfile()?.answers.role === "live";
  const title = isLocal ? `Chi racconta ${city} con te` : `Ecco i locals di ${city}`;
  const [localId, setLocalId] = useState<string | null>(null);
  const giro = useGiro();
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const local = localId ? localOf(localId) : null;
  const visible = useMemo(() => (local ? local.places.map((place) => stopOf(local.id, place)) : ALL), [local]);
  const focused = focus ? (STOP_BY_ID.get(focus.id) ?? null) : null;
  const pins = usePins(visible, giro.stops, focused);

  const clearFocus = useCallback(() => setFocus(null), []);

  // The assistant's cards ask the map to do something: highlight a place, or
  // open a guide. If the card was clicked on another page, the request is
  // already waiting when the map mounts. A highlighted place joins the pins
  // that are shown and a guide opens their panel; the giro stays as it is.
  const { request, done } = useMapRequest();
  const [applied, setApplied] = useState<number | null>(null);
  if (request && request.token !== applied) {
    setApplied(request.token);
    if (request.kind === "place") {
      if (STOP_BY_ID.has(request.id)) setFocus({ id: request.id, token: request.token });
    } else {
      setFocus(null);
      setLocalId(request.id);
    }
  }
  useEffect(() => {
    if (request) done(request.token);
  }, [request, done]);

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
      <CityMap
        className="absolute inset-0"
        pins={pins}
        route={giro.stops}
        onToggle={giro.toggle}
        fitKey={local?.id ?? "all"}
        fit={local ? undefined : CITY}
        padding={padding}
        focus={focus}
        onClearFocus={clearFocus}
      />

      <div className="mil-float mil-in absolute inset-x-3 top-3 z-10 rounded-3xl bg-background px-3 py-2 md:top-4 md:right-auto md:left-4 md:max-w-[calc(100%-29rem)]">
        <h1 className="sr-only">{title}</h1>
        <div
          role="group"
          aria-label="Locals"
          className="mil-rail flex gap-1 py-1 max-md:-mx-3 max-md:overflow-x-auto max-md:px-3"
        >
          {creators.map((item, i) => (
            <Sticker
              key={item.id}
              local={item}
              tilt={TILTS[i % TILTS.length]}
              selected={item.id === localId}
              onSelect={() => setLocalId(item.id === localId ? null : item.id)}
            />
          ))}
        </div>
      </div>

      <aside
        aria-label={local ? `Cosa propone ${local.name}` : "Tutte le proposte"}
        className="mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden rounded-3xl bg-card max-md:inset-x-3 max-md:bottom-20 max-md:h-[44%] md:top-4 md:right-4 md:bottom-24 md:w-[29rem]"
      >
        <div className="flex min-h-[4.75rem] items-center gap-3 border-b border-border p-4">
          {local ? (
            <>
              <button
                type="button"
                aria-label="Torna a tutti i locals"
                onClick={() => setLocalId(null)}
                className="mil-press -ml-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-muted"
              >
                <ArrowLeft aria-hidden="true" className="size-4" />
              </button>
              <Avatar local={local} size={44} />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-semibold">{local.name}</h2>
                <p className="truncate text-sm text-muted-foreground">
                  «{local.theme}» · {local.places.length} posti
                </p>
              </div>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="flex shrink-0 -space-x-3">
                {creators.slice(0, 3).map((item) => (
                  <span key={item.id} className="rounded-full ring-2 ring-card">
                    <Avatar local={item} size={36} />
                  </span>
                ))}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-semibold">Tutte le proposte</h2>
                <p className="truncate text-sm text-muted-foreground tabular-nums">
                  {creators.length} locals · {ALL.length} posti
                </p>
              </div>
            </>
          )}
        </div>
        <div key={local?.id ?? "all"} className="mil-fade min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {local ? <LocalPanel local={local} giro={giro} /> : <AllPanel giro={giro} onOpen={setLocalId} />}
        </div>
      </aside>

      <GiroStrip giro={giro} />
    </div>
  );
}

function usePins(visible: Stop[], stops: Stop[], focused: Stop | null): Pin[] {
  return useMemo(() => {
    const byId = new Map<string, Stop>();
    for (const s of visible) byId.set(s.id, s);
    for (const s of stops) byId.set(s.id, s);
    if (focused) byId.set(focused.id, focused);
    return [...byId.values()].map((stop) => {
      const index = stops.findIndex((s) => s.id === stop.id);
      return { stop, added: index >= 0, number: index >= 0 ? index + 1 : null };
    });
  }, [visible, stops, focused]);
}

function Sticker({ local, tilt, selected, onSelect }: { local: Creator; tilt: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="mil-sticker flex w-[4.5rem] shrink-0 cursor-pointer flex-col items-center select-none"
    >
      <span className="mil-face rounded-full p-1" style={{ background: selected ? "var(--foreground)" : local.tint }}>
        <Avatar local={local} size={56} />
      </span>
      <span className="-mt-2 rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: local.tint, color: local.ink, rotate: tilt }}>
        {local.name}
      </span>
    </button>
  );
}

function GiroStrip({ giro }: { giro: Giro }) {
  const filled = giro.stops.length > 0;
  return (
    <div className="mil-float absolute bottom-3 left-3 right-[4.75rem] z-10 mx-auto flex max-w-[52rem] items-center gap-2 rounded-full bg-foreground py-2 pr-2 pl-5 text-background sm:gap-3 md:right-[5.5rem] md:left-4 md:bottom-4">
      <span className={cn("shrink-0 text-sm font-semibold", filled && "max-sm:sr-only")}>Il tuo itinerario</span>
      {filled ? (
        <>
          <ol className="mil-rail flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 max-sm:-ml-3 sm:gap-1.5">
            {giro.stops.map((stop, i) => {
              const local = localOf(stop.localId);
              return (
                <Fragment key={stop.id}>
                  {i > 0 ? <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-50 max-sm:hidden" /> : null}
                  <li className="mil-in flex shrink-0 items-center gap-1 rounded-full p-1" style={{ background: local.tint, color: local.ink }}>
                    <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                      {i + 1}
                    </span>
                    <span className="max-w-[11rem] truncate pl-1 text-sm font-semibold max-sm:sr-only" title={stop.name}>
                      {stop.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Togli ${stop.name}`}
                      onClick={() => giro.remove(stop.id)}
                      className="relative grid size-6 cursor-pointer place-items-center rounded-full before:absolute before:-inset-2 max-sm:hidden"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </li>
                </Fragment>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={giro.clear}
            className="mil-press mil-ghost h-10 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold select-none"
          >
            Svuota
          </button>
          <Link
            href={ITINERARY_HREF}
            className="mil-press mil-light inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-background pr-3 pl-4 text-sm font-semibold whitespace-nowrap text-foreground select-none"
          >
            Vedi itinerario
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </>
      ) : giro.ready ? (
        <span className="min-w-0 flex-1 truncate py-2.5 text-sm text-background/70">
          Vuoto, per ora. Tocca + su un posto per aggiungerlo.
        </span>
      ) : (
        <span aria-hidden="true" className="h-10 flex-1" />
      )}
    </div>
  );
}
