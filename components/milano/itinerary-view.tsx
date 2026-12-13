"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Footprints, Info, TramFront, X } from "lucide-react";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { cityData, cityHref, profileHref, type CityData } from "./city-data";
import { CityMap, type MapPadding } from "./city-map";
import { rescueFocus } from "./focus";
import { useGiro } from "./giro";
import { formatKm, itineraryOf, legLabel, type Itinerary, type ItineraryStop, type Tip } from "./itinerary";
import { DownloadDialog } from "./itinerary-download";
import { Avatar } from "./local-panel";
import type { Creator } from "./milano";
import { eyebrow, primaryButton } from "./profile-parts";
import { fromPrice } from "./profiles";
import { UndoToast, useUndo } from "./undo-toast";
import "./milano.css";

/** The logo floats over the top of the map, so the stops keep below it. */
const pad = (width: number): MapPadding => ({ topLeft: [48, width >= 768 ? 100 : 76], bottomRight: [48, 48] });

/** Where focus goes when the last stop is removed. */
const TITLE_ID = "itinerary-title";
const removeId = (id: string) => `itinerary-x-${id}`;
const title = "scroll-mt-24 text-4xl leading-[1.15] font-semibold tracking-[-0.02em] text-balance outline-none";

export function CityItinerary({ slug }: { slug: string }) {
  const city = cityData(slug) as CityData;
  const mapHref = cityHref(city.slug);
  const giro = useGiro(city.slug);
  const it = itineraryOf(giro.stops);
  const pins = useMemo(() => giro.stops.map((stop, i) => ({ stop, added: true, number: i + 1 })), [giro.stops]);
  const { offer, offerUndo, dismiss } = useUndo();
  const [asking, setAsking] = useState(false);

  function askEmail(from: string) {
    track("itinerary_download_clicked", city.slug, { stops: it.stops.length, from });
    setAsking(true);
  }

  // From a card, focus moves on to the next card; from the map, the map keeps it.
  function removeStop(id: string, name: string, fromCard: boolean) {
    const before = giro.stops;
    const i = it.stops.findIndex((stop) => stop.id === id);
    const next = it.stops[i + 1] ?? it.stops[i - 1];
    giro.remove(id);
    offerUndo(`Tappa tolta: ${name}`, () => {
      giro.restore(before);
      rescueFocus(removeId(id), TITLE_ID);
    });
    if (fromCard) rescueFocus(next ? removeId(next.id) : TITLE_ID);
  }

  const toast = (
    <UndoToast
      offer={offer}
      onDismiss={dismiss}
      className="fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 md:right-0 md:left-auto md:w-[32rem] md:px-8 lg:w-[38rem] print:hidden"
    />
  );

  if (giro.ready && !it.stops.length) {
    return (
      <div className="mx-auto w-full max-w-[44rem] px-5 pt-[4.5rem] pb-20 md:pt-24">
        <BackLink href={mapHref} />
        <h1 id={TITLE_ID} tabIndex={-1} className={cn(title, "mt-6")}>
          Il tuo itinerario
        </h1>
        <Empty href={mapHref} />
        {toast}
      </div>
    );
  }

  return (
    <div className="w-full md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,38rem)] print:block">
      <div className="relative h-[40dvh] min-h-64 bg-muted md:sticky md:top-0 md:h-dvh print:hidden">
        {giro.ready ? (
          <CityMap
            city={city}
            className="absolute inset-0"
            pins={pins}
            route={giro.stops}
            onToggle={(stop) => removeStop(stop.id, stop.name, false)}
            fitKey="itinerary"
            padding={pad}
            touchDrag={false}
          />
        ) : null}
      </div>

      <div className="min-w-0 px-5 pt-4 pb-20 md:px-8 md:pt-8 print:p-0">
        <BackLink href={mapHref} />
        <header className="mil-in mt-5">
          <span className={eyebrow}>{city.name} · Itinerario</span>
          <h1 id={TITLE_ID} tabIndex={-1} className={cn(title, "mt-2")}>
            Il tuo itinerario
          </h1>
          <p className="mt-3 text-sm text-muted-foreground tabular-nums">{giro.ready ? stats(it) : "\u00a0"}</p>
          <DownloadButton onClick={() => askEmail("top")} className="mt-5 max-sm:w-full" />
        </header>

        <ol aria-label="Tappe in ordine" className="mt-8">
          {it.stops.map((stop, i) => (
            <li key={stop.id} className="mil-in" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
              {stop.leg ? (
                <p className="flex items-center gap-2 py-3 pl-[1.6875rem] text-sm text-muted-foreground tabular-nums">
                  <span aria-hidden="true" className="mr-4 h-6 w-px bg-[repeating-linear-gradient(to_bottom,currentColor_0_2px,transparent_2px_6px)] opacity-60" />
                  {stop.leg.walk ? (
                    <Footprints aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <TramFront aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  {legLabel(stop.leg)}
                </p>
              ) : null}
              <StopCard stop={stop} onRemove={() => removeStop(stop.id, stop.name, true)} />
            </li>
          ))}
        </ol>

        {it.locals.length ? (
          <section aria-labelledby="itinerary-locals" className="mt-14">
            <h2 id="itinerary-locals" className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">
              I locals dietro le tue tappe
            </h2>
            <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">
              Puoi fare il giro da solo, o chiedere a uno di loro di accompagnarti.
            </p>
            <ul className="mt-5 grid gap-2">
              {it.locals.map(({ local, profile, stops }) => (
                <li key={local.id}>
                  <Link
                    href={profile ? profileHref(local) : mapHref}
                    className="mil-press mil-card flex items-center gap-3 rounded-2xl bg-card p-3 pr-4 select-none"
                  >
                    <Avatar local={local} size={48} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base leading-snug font-semibold">{local.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        «{local.theme}» · {profile ? fromPrice(profile) : "Profilo"}
                      </span>
                    </span>
                    <span className="flex shrink-0 -space-x-1.5">
                      <span className="sr-only">
                        {stops.length === 1 ? "Tappa" : "Tappe"} {stops.map((s) => s.number).join(", ")}
                      </span>
                      {stops.map((s) => (
                        <span
                          key={s.id}
                          aria-hidden="true"
                          className="grid size-6 place-items-center rounded-full text-xs font-semibold ring-2 ring-card tabular-nums"
                          style={{ background: local.tint, color: local.ink }}
                        >
                          {s.number}
                        </span>
                      ))}
                    </span>
                    <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <DownloadButton onClick={() => askEmail("bottom")} className="mt-14 w-full" />
      </div>
      {toast}
      <DownloadDialog open={asking} onClose={() => setAsking(false)} city={city} itinerary={it} summary={stats(it)} />
    </div>
  );
}

function DownloadButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className={cn(primaryButton, "cursor-pointer print:hidden", className)}
    >
      <Download aria-hidden="true" className="size-4" />
      Scarica itinerario
    </button>
  );
}

function stats(it: Itinerary) {
  const parts = [
    `${it.stops.length} ${it.stops.length === 1 ? "tappa" : "tappe"}`,
    `${it.locals.length} ${it.locals.length === 1 ? "local" : "locals"}`,
  ];
  if (it.km > 0) parts.push(`circa ${formatKm(it.km)} in tutto`);
  return parts.join(" · ");
}

function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="mil-press -ml-2 inline-flex h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-medium text-muted-foreground print:hidden"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      Torna alla mappa
    </Link>
  );
}

function Empty({ href }: { href: string }) {
  return (
    <div className="mil-in mt-8 rounded-3xl bg-muted px-6 py-10">
      <p className="text-lg leading-snug font-semibold text-balance">Il tuo itinerario è ancora vuoto</p>
      <p className="mt-1.5 max-w-[48ch] text-sm leading-normal text-pretty text-muted-foreground">
        Torna alla mappa e tocca + sui posti che ti incuriosiscono. Li ritrovi qui, in ordine, con chi te li consiglia.
      </p>
      <Link href={href} className={cn(primaryButton, "mt-6")}>
        Vai alla mappa
      </Link>
    </div>
  );
}

function StopCard({ stop, onRemove }: { stop: ItineraryStop; onRemove: () => void }) {
  return (
    <article className="mil-card grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 rounded-3xl bg-card p-4 print:break-inside-avoid">
      <span
        className="grid size-6 place-items-center rounded-full text-xs font-semibold tabular-nums"
        style={{ background: stop.local.tint, color: stop.local.ink, boxShadow: `0 0 0 3px var(--card), 0 0 0 4px ${stop.local.tint}` }}
      >
        <span className="sr-only">Tappa </span>
        {stop.number}
      </span>
      <div className="min-w-0">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg leading-snug font-semibold text-pretty break-words">{stop.name}</h2>
            {stop.tagline ? <p className="mt-0.5 text-[11px] font-medium tracking-[0.06em] text-muted-foreground">{stop.tagline}</p> : null}
          </div>
          <button
            id={removeId(stop.id)}
            type="button"
            aria-label={`Togli ${stop.name} dall’itinerario`}
            onClick={onRemove}
            className="mil-press relative -mt-1 -mr-1 grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-muted text-muted-foreground select-none before:absolute before:-inset-1 print:hidden"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p className="mt-2 max-w-[60ch] text-sm leading-normal text-pretty text-muted-foreground">{stop.place.body}</p>
        <div className="mt-3">
          <LocalChip local={stop.local} />
        </div>
        {stop.tip ? <TipNote tip={stop.tip} local={stop.local} /> : null}
      </div>
    </article>
  );
}

function LocalChip({ local }: { local: Creator }) {
  return (
    <span
      className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full p-0.5 pr-3 text-xs font-semibold"
      style={{ background: local.tint, color: local.ink }}
    >
      <Avatar local={local} size={28} />
      <span className="truncate">Scelto da {local.name}</span>
    </span>
  );
}

function TipNote({ tip, local }: { tip: Tip; local: Creator }) {
  return (
    <div className="mt-3 rounded-2xl bg-muted px-4 py-3">
      <p className="text-[11px] font-semibold tracking-[0.06em] text-muted-foreground uppercase">
        Il consiglio di {local.name} · {tip.when}
      </p>
      <p className="mt-1 text-sm leading-normal text-pretty">“{tip.note}”</p>
      {tip.heads ? (
        <p className="mt-2 flex items-start gap-2 text-sm leading-snug text-pretty">
          <Info aria-hidden="true" className="mt-px size-4 shrink-0" />
          <span>
            <span className="font-semibold">Da sapere:</span> {tip.heads}
          </span>
        </p>
      ) : null}
    </div>
  );
}
