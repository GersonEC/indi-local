"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CityMap, type MapPadding, type Pin } from "./city-map";
import { localOf, stopOf, useGiro, type Giro, type Stop } from "./giro";
import { LocalPanel } from "./local-panel";
import { creators, type Creator } from "./milano";
import { eyebrow } from "./profile-parts";
import "./milano.css";

const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg"];

function padding(width: number): MapPadding {
  if (width >= 1024) return { topLeft: [470, 80], bottomRight: [440, 120] };
  if (width >= 768) return { topLeft: [40, 300], bottomRight: [420, 120] };
  return { topLeft: [24, 260], bottomRight: [24, 360] };
}

export function MilanoLocals({ title, facts }: { title: string; facts: string | null }) {
  const [localId, setLocalId] = useState<string | null>(null);
  const giro = useGiro();
  const local = localId ? localOf(localId) : null;
  const visible = useMemo(() => (local ? local.places.map((place) => stopOf(local.id, place)) : []), [local]);
  const pins = usePins(visible, giro.stops);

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
        fitKey={local?.id ?? "nobody"}
        padding={padding}
      />

      <div className="mil-float mil-in absolute top-4 left-4 z-10 w-[min(27rem,calc(100%-2rem))] rounded-3xl bg-background p-5">
        <span className={eyebrow}>Milano</span>
        <h1 className="mt-2 text-2xl leading-[1.15] font-semibold tracking-[-0.02em] text-balance md:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-normal text-pretty text-muted-foreground">
          {local ? "Tocca un pin o un video per metterlo nel tuo giro." : "Scegline uno: i suoi posti compaiono sulla mappa."}
        </p>
        {facts ? <p className="mt-1 text-sm leading-normal text-muted-foreground tabular-nums max-md:hidden">{facts}</p> : null}
        <div
          role="group"
          aria-label="Locals"
          className="mil-rail mt-4 flex gap-x-1 gap-y-3 py-1 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 md:mt-5 md:flex-wrap"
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

      {local ? (
        <aside
          aria-label={`Cosa propone ${local.name}`}
          className="mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden bg-card max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[58%] max-md:rounded-t-3xl md:top-4 md:right-4 md:bottom-24 md:w-[25rem] md:rounded-3xl"
        >
          <div className="flex items-center gap-3 border-b border-border p-4">
            <Avatar local={local} size={48} />
            <div className="min-w-0 flex-1">
              <h2 className="text-lg leading-snug font-semibold">{local.name}</h2>
              <p className="truncate text-sm text-muted-foreground">
                «{local.theme}» · {local.places.length} posti
              </p>
            </div>
            <button
              type="button"
              aria-label="Chiudi"
              onClick={() => setLocalId(null)}
              className="mil-press grid size-11 cursor-pointer place-items-center rounded-full bg-muted"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <div key={local.id} className="mil-fade min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            <LocalPanel local={local} giro={giro} />
          </div>
        </aside>
      ) : null}

      <GiroStrip giro={giro} hidden={Boolean(local)} />
    </div>
  );
}

function usePins(visible: Stop[], stops: Stop[]): Pin[] {
  return useMemo(() => {
    const byId = new Map<string, Stop>();
    for (const s of visible) byId.set(s.id, s);
    for (const s of stops) byId.set(s.id, s);
    return [...byId.values()].map((stop) => {
      const index = stops.findIndex((s) => s.id === stop.id);
      return { stop, added: index >= 0, number: index >= 0 ? index + 1 : null };
    });
  }, [visible, stops]);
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
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: local.tint, color: local.ink }}
    >
      {local.name[0]}
    </span>
  );
}

function GiroStrip({ giro, hidden }: { giro: Giro; hidden: boolean }) {
  return (
    <div
      className={cn(
        "mil-float absolute inset-x-4 bottom-4 z-10 mx-auto flex max-w-[52rem] items-center gap-3 rounded-full bg-foreground py-2 pr-2 pl-5 text-background",
        hidden && "max-md:hidden",
      )}
    >
      <span className="shrink-0 text-sm font-semibold">Il tuo giro</span>
      {giro.stops.length ? (
        <>
          <ol className="mil-rail flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
            {giro.stops.map((stop, i) => {
              const local = localOf(stop.localId);
              return (
                <Fragment key={stop.id}>
                  {i > 0 ? <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-50" /> : null}
                  <li className="mil-in flex shrink-0 items-center gap-1 rounded-full p-1" style={{ background: local.tint, color: local.ink }}>
                    <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                      {i + 1}
                    </span>
                    <span className="max-w-[11rem] truncate pl-1 text-sm font-semibold" title={stop.name}>
                      {stop.name}
                    </span>
                    <button
                      type="button"
                      aria-label={`Togli ${stop.name}`}
                      onClick={() => giro.remove(stop.id)}
                      className="relative grid size-6 cursor-pointer place-items-center rounded-full before:absolute before:-inset-2"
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
        </>
      ) : (
        <span className="min-w-0 flex-1 truncate py-2.5 text-sm text-background/70">
          Vuoto, per ora. Scegli un local e aggiungi i suoi posti.
        </span>
      )}
    </div>
  );
}
