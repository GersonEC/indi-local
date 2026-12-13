"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight, Minus, Play, X } from "lucide-react";
import { AiBadge } from "@/components/ui/ai-badge";
import { useSavedProfile } from "@/components/onboarding/saved";
import { cn } from "@/lib/utils";
import { useMapRequest } from "./assistant";
import { CategoryFilters } from "./category-filters";
import { cityData, itineraryHref, localsIn, type CityData } from "./city-data";
import { CityMap, type MapFocus, type MapPadding, type Pin } from "./city-map";
import { CATEGORIES, countByCategory, inCategories, type CategoryId } from "./filters";
import { rescueFocus } from "./focus";
import { localOf, sameStops, stopOf, useGiro, type Giro, type Stop } from "./giro";
import { formatKm, formatMinutes } from "./itinerary";
import { AllPanel, Avatar, LocalPanel } from "./local-panel";
import type { Creator } from "./milano";
import { travelOf } from "./plan";
import { UndoToast, useUndo } from "./undo-toast";
import "./milano.css";

const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg"];

/** What a city's map works from, worked out once per city: its data never changes. */
type CityView = {
  all: Stop[];
  byId: Map<string, Stop>;
  /** What the map frames when it opens. */
  home: Stop[];
  posters: Map<string, string>;
  /** The locals with a sticker in the bar. */
  locals: Creator[];
  /** The filters with places on this map. */
  categories: CategoryId[];
};

const VIEWS = new Map<string, CityView>();

function viewOf(city: CityData): CityView {
  let view = VIEWS.get(city.slug);
  if (!view) {
    const all = city.creators.flatMap((c) => c.places.map((place) => stopOf(c.id, place)));
    const core = city.core;
    const counts = countByCategory(all.map((stop) => stop.id));
    view = {
      all,
      byId: new Map(all.map((stop) => [stop.id, stop])),
      home: core ? all.filter((s) => Math.abs(s.lat - core.lat) < core.dLat && Math.abs(s.lng - core.lng) < core.dLng) : all,
      posters: new Map(city.creators.flatMap((c) => c.videos.map((video) => [video.place.id, video.poster] as const))),
      locals: localsIn(city),
      categories: CATEGORIES.filter(({ id }) => counts[id] > 0).map(({ id }) => id),
    };
    VIEWS.set(city.slug, view);
  }
  return view;
}

const NO_STOPS: Stop[] = [];

type Travel = ReturnType<typeof travelOf>;

function sumTravel(parts: Travel[]): Travel {
  return parts.reduce((sum, part) => ({ km: sum.km + part.km, minutes: sum.minutes + part.minutes }), { km: 0, minutes: 0 });
}

/**
 * The visitor's itinerary split into the days of the assistant's plan. Each
 * stop keeps its day, and a place added later joins the last day; the days
 * never go backwards, so they read in the itinerary's order. Null once none of
 * the plan's stops are left.
 */
function daysOf(plan: Stop[][] | null, stops: Stop[]): Stop[][] | null {
  if (!plan?.length) return null;
  const dayOf = new Map(plan.flatMap((day, d) => day.map((stop) => [stop.id, d] as const)));
  if (!stops.some((stop) => dayOf.has(stop.id))) return null;
  const days: Stop[][] = plan.map(() => []);
  let d = 0;
  for (const stop of stops) {
    d = Math.max(d, dayOf.get(stop.id) ?? plan.length - 1);
    days[d].push(stop);
  }
  return days.filter((day) => day.length > 0);
}

/** A group of stops in the itinerary sidebar: one day, or the visitor's own stops when they have no days. */
type Section = { key: string; title: string; day: boolean; stops: Stop[] };

function daySections(days: Stop[][], prefix: string): Section[] {
  return days.map((day, i) => ({ key: `${prefix}${i}`, title: `Giorno ${i + 1}`, day: true, stops: day }));
}

/**
 * On a wide screen the map keeps clear of what floats on each side: the
 * itinerary or the videos in the left column, under the locals bar and as wide
 * as it, and the chat or the videos on the right.
 */
function padding(width: number, left: boolean, right: boolean, tall: boolean): MapPadding {
  if (width >= 768) return { topLeft: [left ? 490 : 40, 260], bottomRight: [right ? 480 : 40, tall ? 150 : 100] };
  return { topLeft: [16, 200], bottomRight: [16, right ? 440 : tall ? 150 : 100] };
}

export function CityLocals({ slug }: { slug: string }) {
  const city = cityData(slug) as CityData;
  const { all, byId: stopById, home, posters, locals, categories: options } = useMemo(() => viewOf(city), [city]);
  const isLocal = useSavedProfile()?.answers.role === "live";
  const title = isLocal ? `Chi racconta ${city.name} con te` : `Ecco i locals di ${city.name}`;
  const [localId, setLocalId] = useState<string | null>(null);
  const giro = useGiro(city.slug);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const local = localId ? localOf(localId) : null;
  // The filters narrow the places shown on the map, within the guide being looked at.
  const [categories, setCategories] = useState<CategoryId[]>([]);
  const inScope = useMemo(() => (local ? local.places.map((place) => stopOf(local.id, place)) : all), [local, all]);
  const visible = useMemo(() => inScope.filter((stop) => inCategories(stop.id, categories)), [inScope, categories]);
  const categoryCounts = useMemo(() => countByCategory(inScope.map((stop) => stop.id)), [inScope]);
  const toggleCategory = useCallback(
    (id: CategoryId) => setCategories((chosen) => (chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id])),
    [],
  );
  const clearCategories = useCallback(() => setCategories([]), []);
  const focused = focus ? (stopById.get(focus.id) ?? null) : null;
  const { request, done, choosing, chatOpen, plan, planToken, createPlan } = useMapRequest();
  // The assistant's itinerary is already the visitor's: the map and the sidebar
  // keep its days while the visitor changes it.
  const days = useMemo(() => (giro.ready ? daysOf(plan, giro.stops) : null), [plan, giro.ready, giro.stops]);
  const dayStops = useMemo(() => days?.flat() ?? NO_STOPS, [days]);

  // The videos panel steps aside while there is an itinerary to read, and the
  // visitor can open or close it either way. null follows the itinerary.
  const [videosChoice, setVideosChoice] = useState<boolean | null>(null);
  const [seenToken, setSeenToken] = useState(planToken);
  if (seenToken !== planToken) {
    setSeenToken(planToken);
    setVideosChoice(null);
  }

  // A new itinerary is framed when it lands. A guide or filter picked after
  // that frames its own places instead.
  const planStops = useMemo(() => plan?.flat() ?? NO_STOPS, [plan]);
  const scope = `${local?.id ?? "all"}:${categories.join("+")}`;
  const [framing, setFraming] = useState({ token: planToken, scope, plan: false });
  if (framing.token !== planToken) setFraming({ token: planToken, scope, plan: true });
  else if (framing.scope !== scope) setFraming({ token: planToken, scope, plan: false });
  const framePlan = framing.token === planToken && framing.scope === scope && framing.plan;

  // The itinerary sidebar, day by day while the assistant's days still hold.
  const sections = useMemo<Section[] | null>(() => {
    if (days) return daySections(days, "day");
    return giro.stops.length > 0 ? [{ key: "own", title: "Le tue tappe", day: false, stops: giro.stops }] : null;
  }, [days, giro.stops]);
  // Still exactly what the assistant planned.
  const byAi = plan !== null && sameStops(planStops, giro.stops);
  const videosOpen = videosChoice ?? sections === null;
  // With the chat on the right, the videos open over the itinerary on the left.
  const itineraryShown = sections !== null && !(videosOpen && chatOpen);
  const left = (videosOpen && chatOpen) || itineraryShown;
  const right = chatOpen || videosOpen;
  // With stops in it the itinerary bar takes two rows, so what floats above it sits higher.
  const tallStrip = giro.stops.length > 0;
  const showStop = useCallback((stop: Stop) => setFocus({ id: stop.id, token: Date.now() }), []);
  const pickLocal = useCallback((id: string | null) => {
    setLocalId(id);
    if (id) setVideosChoice(true);
  }, []);

  // Whatever takes stops out of the itinerary can be undone for a few seconds.
  const { offer, offerUndo, dismiss } = useUndo();
  const changeStops = (change: () => void, message: string, focusAfterUndo: string) => {
    const before = giro.stops;
    change();
    offerUndo(message, () => {
      giro.restore(before);
      rescueFocus(focusAfterUndo, STRIP_MAIN, STRIP_ID);
    });
  };
  const removeStop = (stop: Stop) => changeStops(() => giro.remove(stop.id), `Tappa tolta: ${stop.name}`, stripRemoveId(stop.id));
  const clearStops = () => changeStops(giro.clear, "Itinerario svuotato", STRIP_MAIN);

  const pins = usePins(visible, giro.stops, focused, dayStops);
  const clearFocus = useCallback(() => setFocus(null), []);

  // The assistant's cards ask the map to do something: highlight a place, or
  // open a guide. If the card was clicked on another page, the request is
  // already waiting when the map mounts. A highlighted place joins the pins
  // that are shown and a guide opens their panel; the giro stays as it is.
  const [applied, setApplied] = useState<number | null>(null);
  if (request && request.token !== applied) {
    setApplied(request.token);
    if (request.kind === "place") {
      if (stopById.has(request.id)) setFocus({ id: request.id, token: request.token });
    } else {
      setFocus(null);
      setLocalId(request.id);
      setVideosChoice(true);
    }
  }
  useEffect(() => {
    if (request) done(request.token);
  }, [request, done]);

  useEffect(() => {
    if (!localId) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector(".leaflet-popup")) setLocalId(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [localId]);

  return (
    // The whole screen: the header floats over the map, leaving just its logo in the top left corner.
    <div className="relative isolate h-dvh min-h-[36rem] w-full overflow-hidden">
      <CityMap
        city={city}
        className="absolute inset-0"
        pins={pins}
        // Planned by the assistant, the itinerary is drawn day by day; otherwise as one dotted route.
        route={days ? NO_STOPS : giro.stops}
        plan={days}
        choosing={choosing}
        onToggle={giro.toggle}
        fitKey={`${scope}:${planToken}`}
        fit={
          framePlan && planStops.length > 0
            ? planStops
            : categories.length > 0 && visible.length > 0
              ? visible
              : local
                ? undefined
                : home
        }
        padding={(width) => padding(width, left, right, tallStrip)}
        focus={focus}
        onClearFocus={clearFocus}
      />

      <div className="mil-float mil-in absolute inset-x-3 top-[3.75rem] z-10 rounded-3xl bg-background px-3 py-2 max-md:rounded-[1.25rem] max-md:py-1.5 md:top-[5.25rem] md:right-auto md:left-4 md:w-[28.5rem]">
        <h1 className="sr-only">{title}</h1>
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Locals"
            className="mil-rail flex min-w-0 flex-1 gap-1 overflow-x-auto py-1 max-md:-ml-3 max-md:pl-3"
          >
            {locals.map((item, i) => (
              <Sticker
                key={item.id}
                local={item}
                tilt={TILTS[i % TILTS.length]}
                selected={item.id === localId}
                onSelect={() => pickLocal(item.id === localId ? null : item.id)}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Video dei locals"
            title="Video dei locals"
            aria-expanded={videosOpen}
            aria-controls="mil-videos"
            onClick={() => setVideosChoice(!videosOpen)}
            className={cn(
              "mil-press relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full select-none max-md:size-9 max-md:before:absolute max-md:before:-inset-1",
              videosOpen ? "bg-muted text-foreground" : "mil-dark bg-foreground text-background",
            )}
          >
            <Play aria-hidden="true" className="ml-0.5 size-4 fill-current" strokeWidth={0} />
          </button>
        </div>
        <CategoryFilters
          options={options}
          chosen={categories}
          counts={categoryCounts}
          shown={visible.length}
          onToggle={toggleCategory}
          onClear={clearCategories}
        />
      </div>

      {sections ? (
        <ItinerarySidebar
          title="Il tuo itinerario"
          sections={sections}
          byAi={byAi}
          posters={posters}
          onShow={showStop}
          // A phone has room for the bar along the bottom only.
          className={cn("max-md:hidden", !itineraryShown && "md:hidden", tallStrip && "md:bottom-36")}
        />
      ) : null}

      <aside
        id="mil-videos"
        hidden={!videosOpen}
        aria-label={local ? `Cosa propone ${local.name}` : "Tutte le proposte"}
        className={cn(
          "mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden rounded-3xl bg-card max-md:inset-x-3 max-md:bottom-20 max-md:h-[44%] md:bottom-24 md:w-[28.5rem]",
          // The chat takes the right side while it is open, so the panel moves under the locals bar on the left.
          chatOpen ? "md:top-[17rem] md:left-4" : "md:top-4 md:right-4",
          tallStrip && "max-md:bottom-32 md:bottom-36",
        )}
      >
        <div className="flex min-h-[4.75rem] items-center gap-3 border-b border-border p-4">
          {local ? (
            <>
              <button
                type="button"
                aria-label="Torna a tutti i locals"
                onClick={() => pickLocal(null)}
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
                {locals.slice(0, 3).map((item) => (
                  <span key={item.id} className="rounded-full ring-2 ring-card">
                    <Avatar local={item} size={36} />
                  </span>
                ))}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg leading-snug font-semibold">Tutte le proposte</h2>
                <p className="truncate text-sm text-muted-foreground tabular-nums">
                  {locals.length} locals · {all.length} posti
                </p>
              </div>
            </>
          )}
          <button
            type="button"
            aria-label="Riduci i video"
            onClick={() => setVideosChoice(false)}
            className="mil-press -mr-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-muted"
          >
            <Minus aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div key={local?.id ?? "all"} className="mil-fade min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          {local ? <LocalPanel local={local} giro={giro} /> : <AllPanel creators={city.creators} giro={giro} onOpen={pickLocal} />}
        </div>
      </aside>

      <GiroStrip
        giro={giro}
        itinerary={itineraryHref(city.slug)}
        onCreatePlan={createPlan}
        onShow={showStop}
        onRemove={removeStop}
        onClear={clearStops}
      />

      <UndoToast
        offer={offer}
        onDismiss={dismiss}
        className={cn(
          "absolute inset-x-3 z-30 md:right-[5.5rem] md:left-4",
          tallStrip ? "bottom-[8.25rem] md:bottom-[8.5rem]" : "bottom-[4.75rem] md:bottom-20",
        )}
      />
    </div>
  );
}

function usePins(
  visible: Stop[],
  stops: Stop[],
  focused: Stop | null,
  /** The itinerary, when it is drawn day by day as the assistant planned it. */
  planned: Stop[],
): Pin[] {
  return useMemo(() => {
    const byId = new Map<string, Stop>();
    for (const s of visible) byId.set(s.id, s);
    for (const s of stops) byId.set(s.id, s);
    if (focused) byId.set(focused.id, focused);
    const inPlan = new Set(planned.map((s) => s.id));
    return [...byId.values()].map((stop) => {
      const index = stops.findIndex((s) => s.id === stop.id);
      return { stop, added: index >= 0, planned: inPlan.has(stop.id), number: index >= 0 ? index + 1 : null };
    });
  }, [visible, stops, focused, planned]);
}

/** The itinerary on the left of the map, day by day. A stop flies the map to its pin. */
function ItinerarySidebar({
  title,
  sections,
  byAi,
  posters,
  onShow,
  className,
}: {
  title: string;
  sections: Section[];
  /** The stops are the assistant's itinerary, chosen from the visitor's interests. */
  byAi: boolean;
  /** The poster of each place's video, by place id. */
  posters: Map<string, string>;
  onShow: (stop: Stop) => void;
  className?: string;
}) {
  const count = sections.reduce((n, section) => n + section.stops.length, 0);
  const days = sections.filter((section) => section.day).length;
  const travel = sumTravel(sections.map((section) => travelOf(section.stops)));
  const firsts = sections.reduce<number[]>((acc, _section, i) => [...acc, i ? acc[i - 1] + sections[i - 1].stops.length : 1], []);
  return (
    <aside
      aria-label={title}
      className={cn(
        "mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden rounded-3xl bg-card max-md:inset-x-3 max-md:bottom-20 max-md:h-[44%] md:top-[17rem] md:bottom-24 md:left-4 md:w-[28.5rem]",
        className,
      )}
    >
      <div className="flex min-h-[4.75rem] items-center gap-3 border-b border-border p-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-semibold">{title}</h2>
          <p className="truncate text-sm text-muted-foreground tabular-nums">
            {days > 1 ? `${days} giorni · ` : ""}
            {count} {count === 1 ? "tappa" : "tappe"} · {formatKm(travel.km)}
          </p>
        </div>
        {byAi ? (
          <AiBadge className="max-w-[11.5rem] shrink-0">Proposta dall’AI in base ai tuoi interessi</AiBadge>
        ) : null}
      </div>
      <div className="mil-fade min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        <div className="grid content-start gap-6">
          {sections.map((section, s) => {
            const part = travelOf(section.stops);
            return (
              <section key={section.key} aria-labelledby={`mil-it-${section.key}`}>
                <h3
                  id={`mil-it-${section.key}`}
                  className={cn("text-base leading-snug font-semibold", sections.length === 1 && !section.day && "sr-only")}
                >
                  {section.title}
                  {section.stops.length > 1 ? (
                    <span className="font-normal text-muted-foreground tabular-nums">
                      {" "}
                      · {formatKm(part.km)} · {formatMinutes(part.minutes)}
                    </span>
                  ) : null}
                </h3>
                <ol className={cn("grid gap-2", !(sections.length === 1 && !section.day) && "mt-3")}>
                  {section.stops.map((stop, i) => {
                    const local = localOf(stop.localId);
                    const number = firsts[s] + i;
                    const poster = posters.get(stop.id);
                    return (
                      <li key={stop.id}>
                        <button
                          type="button"
                          aria-label={`Tappa ${number}: mostra ${stop.name} sulla mappa`}
                          onClick={() => onShow(stop)}
                          className="mil-press flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl bg-muted p-2 pr-3 text-start select-none"
                        >
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                            {number}
                          </span>
                          {poster ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={poster}
                              alt=""
                              width={40}
                              height={50}
                              loading="lazy"
                              className="aspect-[4/5] w-10 shrink-0 rounded-lg bg-background object-cover outline outline-1 -outline-offset-1 outline-black/10"
                            />
                          ) : (
                            <Avatar local={local} size={40} />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm leading-snug font-semibold text-pretty break-words">{stop.name}</span>
                            <span className="block truncate text-sm text-muted-foreground">Con {local.name}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

function Sticker({ local, tilt, selected, onSelect }: { local: Creator; tilt: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="mil-sticker flex w-[4.5rem] shrink-0 cursor-pointer flex-col items-center select-none max-md:w-auto max-md:min-w-[3.25rem] max-md:[--avatar-size:2.5rem]"
    >
      <span className="mil-face rounded-full p-1 max-md:p-[3px]" style={{ background: selected ? "var(--foreground)" : local.tint }}>
        <Avatar local={local} size={56} />
      </span>
      <span
        className="-mt-2 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap max-md:-mt-1.5 max-md:px-2 max-md:text-[11px]"
        style={{ background: local.tint, color: local.ink, rotate: tilt }}
      >
        {local.name}
      </span>
    </button>
  );
}

/** Grows a 40px control's hit area to 44px without changing how it looks. */
const HIT = "relative before:absolute before:-inset-0.5";

/** The strip's main action, where focus goes when the control that had it goes away. */
const STRIP_ID = "mil-strip";
const STRIP_MAIN = "mil-strip-main";
const stripRemoveId = (id: string) => `mil-strip-x-${id}`;

/** Focus moves on once the strip has redrawn after an action. */
function afterStripAction(action: () => void) {
  return () => {
    action();
    rescueFocus(STRIP_MAIN, STRIP_ID);
  };
}

const STRIP =
  "mil-float absolute inset-x-3 bottom-3 z-10 mx-auto max-w-[52rem] bg-foreground text-background outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground md:right-[5.5rem] md:bottom-4 md:left-4";
/** Stops on top with the whole width, actions underneath. The corners follow the buttons inside, 8px in. */
const STRIP_TALL = "grid gap-1.5 rounded-[1.75rem] p-2";

function StripTitle({ label, count }: { label: string; count: number }) {
  return (
    <p className="min-w-0 truncate pl-1 text-sm font-semibold max-sm:sr-only">
      {label}
      <span className="font-normal text-background/60 tabular-nums">
        {" "}
        · {count} {count === 1 ? "tappa" : "tappe"}
      </span>
    </p>
  );
}

function GiroStrip({
  giro,
  itinerary,
  onCreatePlan,
  onShow,
  onRemove,
  onClear,
  className,
}: {
  giro: Giro;
  /** The itinerary page of this map. */
  itinerary: string;
  /** Plans an itinerary without the chat, on maps the assistant does not know yet. */
  onCreatePlan: (() => void) | null;
  /** Flies the map to a stop and opens its card. */
  onShow: (stop: Stop) => void;
  onRemove: (stop: Stop) => void;
  onClear: () => void;
  className?: string;
}) {
  if (giro.stops.length > 0) {
    return (
      <div id={STRIP_ID} tabIndex={-1} className={cn(STRIP, STRIP_TALL, className)}>
        <div className="flex min-w-0 items-center gap-2">
          <ol className="mil-rail mil-rail-quiet flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 max-sm:justify-center-safe sm:gap-1.5">
            {giro.stops.map((stop, i) => {
              const local = localOf(stop.localId);
              return (
                <Fragment key={stop.id}>
                  {i > 0 ? <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-50 max-sm:hidden" /> : null}
                  <li className="mil-in flex shrink-0 items-center rounded-full" style={{ background: local.tint, color: local.ink }}>
                    <button
                      type="button"
                      aria-label={`Tappa ${i + 1}: mostra ${stop.name} sulla mappa`}
                      title={stop.name}
                      onClick={() => onShow(stop)}
                      className="mil-press flex cursor-pointer items-center gap-1 rounded-full p-1 select-none"
                    >
                      <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                        {i + 1}
                      </span>
                      <span className="max-w-[11rem] truncate pl-1 text-sm font-semibold max-sm:sr-only">{stop.name}</span>
                    </button>
                    <button
                      id={stripRemoveId(stop.id)}
                      type="button"
                      aria-label={`Togli ${stop.name}`}
                      onClick={() => {
                        const next = giro.stops[i + 1] ?? giro.stops[i - 1];
                        onRemove(stop);
                        rescueFocus(next ? stripRemoveId(next.id) : STRIP_MAIN, STRIP_MAIN, STRIP_ID);
                      }}
                      className="relative mr-1 grid size-6 cursor-pointer place-items-center rounded-full before:absolute before:-inset-2 max-sm:hidden"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
        <div className="flex items-center gap-2">
          <StripTitle label="Il tuo itinerario" count={giro.stops.length} />
          <div className="ml-auto flex items-center gap-1.5 max-sm:flex-1 sm:gap-2">
            <button
              type="button"
              onClick={afterStripAction(onClear)}
              className={cn(
                "mil-press mil-ghost h-10 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold select-none max-sm:flex-auto max-sm:px-3",
                HIT,
              )}
            >
              Svuota
            </button>
            <Link
              id={STRIP_MAIN}
              href={itinerary}
              className={cn(
                "mil-press mil-light inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-full bg-background pr-3 pl-4 text-sm font-semibold whitespace-nowrap text-foreground select-none max-sm:flex-auto max-sm:pr-2.5 max-sm:pl-3",
                HIT,
              )}
            >
              Vedi itinerario
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div id={STRIP_ID} tabIndex={-1} className={cn(STRIP, "flex items-center gap-2 rounded-full py-2 pr-2 pl-5 sm:gap-3", className)}>
      <span className="shrink-0 text-sm font-semibold max-sm:sr-only">Il tuo itinerario</span>
      {giro.ready ? (
        <>
          {/* Wraps rather than truncates: it's the only hint for how to start. */}
          <span className="line-clamp-2 min-w-0 flex-1 py-1 text-sm leading-snug text-pretty text-background/70">
            <span className="sm:hidden">Itinerario vuoto. </span>
            <span className="max-sm:hidden">Vuoto, per ora. </span>
            Tocca un posto per aggiungerlo.
          </span>
          {onCreatePlan ? (
            <button
              id={STRIP_MAIN}
              type="button"
              onClick={onCreatePlan}
              className={cn(
                "mil-press mil-light inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-background pr-3 pl-4 text-sm font-semibold whitespace-nowrap text-foreground select-none",
                HIT,
              )}
            >
              Crea itinerario
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </>
      ) : (
        <span aria-hidden="true" className="h-10 flex-1" />
      )}
    </div>
  );
}
