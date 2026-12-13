"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, ChevronUp, Minus, Play, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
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

export type CompareView = "mine" | "ai" | "both";

const NO_STOPS: Stop[] = [];

type Travel = ReturnType<typeof travelOf>;

function sumTravel(parts: Travel[]): Travel {
  return parts.reduce((sum, part) => ({ km: sum.km + part.km, minutes: sum.minutes + part.minutes }), { km: 0, minutes: 0 });
}

/** "6 tappe · 14,9 km · 1 h 30 min", for the tooltip of a choice in the compare control. */
function travelTitle(count: number, travel: Travel): string {
  return `${count} tappe · ${formatKm(travel.km)} · ${formatMinutes(travel.minutes)}`;
}

/** A group of stops in the itinerary sidebar: one day, or the visitor's own stops when they have no days. */
type Section = { key: string; title: string; day: boolean; stops: Stop[] };

function daySections(days: Stop[][], prefix: string): Section[] {
  return days.filter((day) => day.length > 0).map((day, i) => ({ key: `${prefix}${i}`, title: `Giorno ${i + 1}`, day: true, stops: day }));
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
  const { request, done, choosing, chatOpen, preview: chosen, previewToken, clearPreview, createPlan } = useMapRequest();
  // The assistant's itinerary is a proposal until it becomes the visitor's own;
  // from then on the map shows it as their itinerary, like any other.
  const planStops = useMemo(() => chosen?.flat() ?? [], [chosen]);
  const preview = chosen && !(giro.ready && planStops.every((stop) => giro.has(stop.id))) ? chosen : null;

  // With a proposal pending and places of their own saved, the visitor can look
  // at their own itinerary, the assistant's, or both on the map. Each new
  // proposal starts on the assistant's.
  const [view, setView] = useState<CompareView>("ai");
  // The videos panel steps aside while there is an itinerary to read, and the
  // visitor can open or close it either way. null follows the itinerary.
  const [videosChoice, setVideosChoice] = useState<boolean | null>(null);
  const [seenToken, setSeenToken] = useState(previewToken);
  if (seenToken !== previewToken) {
    setSeenToken(previewToken);
    setView("ai");
    setVideosChoice(null);
  }
  const comparing = preview !== null && giro.stops.length > 0;
  const shown: CompareView = comparing ? view : "ai";
  const showPlan = preview !== null && shown !== "mine";
  const showOwn = preview === null || shown !== "ai";
  const both = showPlan && showOwn && giro.stops.length > 0;

  // Counts every time the visitor picks another view, so the map frames what it now shows.
  const [viewTick, setViewTick] = useState(0);
  const chooseView = useCallback((next: CompareView) => {
    setView(next);
    setViewTick((tick) => tick + 1);
  }, []);

  // Seen together, the two itineraries read as one: the visitor's own stops
  // first, then the assistant's after them, the way adding them would leave it.
  const together = useMemo(
    () => (both ? [...giro.stops, ...planStops.filter((stop) => !giro.stops.some((own) => own.id === stop.id))] : null),
    [both, giro.stops, planStops],
  );
  const numbers = useMemo(() => (together ? new Map(together.map((stop, i) => [stop.id, i + 1])) : null), [together]);

  // What the map frames: the stops of the view being shown.
  const framed = useMemo(() => {
    if (comparing) return shown === "mine" ? giro.stops : shown === "ai" ? planStops : (together ?? planStops);
    return showPlan ? planStops : null;
  }, [comparing, shown, giro.stops, planStops, together, showPlan]);

  // The itinerary sidebar: the assistant's proposal while it is shown, the
  // visitor's own itinerary otherwise. Their own keeps the assistant's days
  // when it is still exactly what the assistant planned.
  const sections = useMemo<Section[] | null>(() => {
    const own: Section[] =
      chosen && sameStops(planStops, giro.stops)
        ? daySections(chosen, "own")
        : [{ key: "own", title: "Le tue tappe", day: false, stops: giro.stops }];
    if (preview && showPlan && both) {
      return [{ key: "own", title: "Il tuo itinerario", day: false, stops: giro.stops }, ...daySections(preview, "ai")];
    }
    if (preview && showPlan) return daySections(preview, "ai");
    return giro.stops.length > 0 ? own : null;
  }, [chosen, planStops, giro.stops, showPlan, both, preview]);
  // The sidebar shows only what the assistant planned: its proposal, or the
  // visitor's itinerary while it is still exactly that proposal.
  const byAi = showPlan ? !both : chosen !== null && sameStops(planStops, giro.stops);
  const videosOpen = videosChoice ?? sections === null;
  // With the chat on the right, the videos open over the itinerary on the left.
  const itineraryShown = sections !== null && !(videosOpen && chatOpen);
  const left = (videosOpen && chatOpen) || itineraryShown;
  const right = chatOpen || videosOpen;
  // With stops in it the itinerary bar takes two rows, so what floats above it sits higher.
  const tallStrip = showPlan || giro.stops.length > 0;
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
  const takeProposal = () => changeStops(() => giro.replaceAll(planStops), "Itinerario sostituito con la proposta", STRIP_MAIN);
  const addProposal = () => {
    if (giro.stops.length === 0) giro.addMany(planStops);
    else changeStops(() => giro.addMany(planStops), "Tappe aggiunte dopo le tue", STRIP_MAIN);
  };

  const pins = usePins(visible, giro.stops, focused, showPlan ? planStops : NO_STOPS, showOwn, numbers);
  const compare = comparing
    ? {
        view: shown,
        onView: chooseView,
        counts: { mine: giro.stops.length, ai: planStops.length, both: together?.length ?? planStops.length },
        ownTitle: travelTitle(giro.stops.length, travelOf(giro.stops)),
        planTitle: travelTitle(planStops.length, sumTravel(preview.map(travelOf))),
      }
    : null;

  // A click on the empty map takes away the highlight first, then the
  // itinerary the assistant chose.
  const clearFocus = useCallback(() => {
    if (focus) setFocus(null);
    else clearPreview();
  }, [focus, clearPreview]);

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
        // While an itinerary from the assistant is shown, the visitor's own route steps aside.
        route={showOwn ? giro.stops : NO_STOPS}
        plan={showPlan ? preview : null}
        both={both}
        choosing={choosing}
        onToggle={giro.toggle}
        // A new itinerary frames its own stops once; clearing it leaves the view alone.
        fitKey={`${local?.id ?? "all"}:${previewToken}:${viewTick}:${categories.join("+")}`}
        fit={
          framed && framed.length > 0
            ? framed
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
          title={showPlan ? (both ? "Il tuo e la proposta dell’AI" : "Proposta dell’AI") : "Il tuo itinerario"}
          sections={sections}
          byAi={byAi}
          numbers={numbers}
          posters={posters}
          onShow={showStop}
          onMove={(stop, by) => giro.move(stop.id, by)}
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
        proposal={showPlan ? planStops : null}
        numbers={numbers}
        compare={compare}
        onAddProposal={addProposal}
        onUseProposal={takeProposal}
        onDiscardProposal={clearPreview}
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
  planned: Stop[],
  showOwn: boolean,
  /** With both itineraries on the map, one numbering for all of their stops. */
  numbers: Map<string, number> | null,
): Pin[] {
  return useMemo(() => {
    const byId = new Map<string, Stop>();
    for (const s of visible) byId.set(s.id, s);
    for (const s of stops) byId.set(s.id, s);
    for (const s of planned) byId.set(s.id, s);
    if (focused) byId.set(focused.id, focused);
    return [...byId.values()].map((stop) => {
      const index = stops.findIndex((s) => s.id === stop.id);
      const order = planned.findIndex((s) => s.id === stop.id);
      const shared = numbers?.get(stop.id);
      // A stop of the assistant's itinerary shows its place in that itinerary.
      if (order >= 0) return { stop, added: index >= 0, planned: true, number: shared ?? order + 1 };
      return { stop, added: index >= 0, number: index >= 0 && showOwn ? (shared ?? index + 1) : null };
    });
  }, [visible, stops, focused, planned, showOwn, numbers]);
}

/** The itinerary on the left of the map, day by day. A stop flies the map to its pin. */
function ItinerarySidebar({
  title,
  sections,
  byAi,
  numbers,
  posters,
  onShow,
  onMove,
  className,
}: {
  title: string;
  sections: Section[];
  /** The stops are the assistant's itinerary, chosen from the visitor's interests. */
  byAi: boolean;
  /** With both itineraries shown, the number of each stop in the combined itinerary. */
  numbers: Map<string, number> | null;
  /** The poster of each place's video, by place id. */
  posters: Map<string, string>;
  onShow: (stop: Stop) => void;
  /** Moves a stop of the visitor's own itinerary one place earlier or later. */
  onMove: (stop: Stop, by: -1 | 1) => void;
  className?: string;
}) {
  const count = sections.reduce((n, section) => n + section.stops.length, 0);
  const days = sections.filter((section) => section.day).length;
  const ownCount = sections.reduce((n, section) => n + (section.key.startsWith("own") ? section.stops.length : 0), 0);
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
                    const number = numbers?.get(stop.id) ?? firsts[s] + i;
                    // Only the visitor's own stops can be moved, not a proposal that is not theirs yet.
                    const own = section.key.startsWith("own");
                    const poster = posters.get(stop.id);
                    return (
                      <li key={stop.id} className="flex items-center rounded-2xl bg-muted">
                        <button
                          type="button"
                          aria-label={`Tappa ${number}: mostra ${stop.name} sulla mappa`}
                          onClick={() => onShow(stop)}
                          className={cn(
                            "mil-press flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl p-2 text-start select-none",
                            own ? "pr-1" : "pr-3",
                          )}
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
                        {own ? (
                          // The order of the visitor's own itinerary is theirs to change.
                          <div className="flex shrink-0 flex-col pr-1.5">
                            <button
                              type="button"
                              aria-label={`Sposta ${stop.name} più in alto`}
                              title="Sposta su"
                              disabled={number === 1}
                              onClick={() => onMove(stop, -1)}
                              className="mil-press grid size-7 cursor-pointer place-items-center rounded-full hover:bg-background disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                            >
                              <ChevronUp aria-hidden="true" className="size-4" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Sposta ${stop.name} più in basso`}
                              title="Sposta giù"
                              disabled={number === ownCount}
                              onClick={() => onMove(stop, 1)}
                              className="mil-press grid size-7 cursor-pointer place-items-center rounded-full hover:bg-background disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                            >
                              <ChevronDown aria-hidden="true" className="size-4" />
                            </button>
                          </div>
                        ) : null}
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

type Compare = {
  view: CompareView;
  onView: (view: CompareView) => void;
  counts: Record<CompareView, number>;
  ownTitle: string;
  planTitle: string;
};

/** A menu that switches the map between the visitor's itinerary, the assistant's, and both at once. */
function CompareMenu({ compare }: { compare: Compare }) {
  const options: { id: CompareView; label: string; detail: string }[] = [
    { id: "mine", label: "Il mio", detail: compare.ownTitle },
    { id: "ai", label: "Proposta dell’AI", detail: compare.planTitle },
    { id: "both", label: "Entrambi", detail: "Il tuo tratteggiato, quello dell’AI continuo" },
  ];
  const current = options.find((option) => option.id === compare.view) ?? options[1];
  const shown = `${current.label.replace("Proposta dell’AI", "AI")} (${compare.counts[compare.view]})`;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${shown}, confronta gli itinerari`}
          className={cn(
            "mil-press mil-ghost inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white/10 pr-3 pl-4 text-sm font-semibold whitespace-nowrap select-none",
            HIT,
          )}
        >
          {shown}
          <ChevronDown aria-hidden="true" className="size-4 opacity-70" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={12}
          className="z-50 w-72 origin-(--radix-dropdown-menu-content-transform-origin) rounded-2xl bg-popover p-1.5 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
        >
          <DropdownMenu.RadioGroup value={compare.view} onValueChange={(value) => compare.onView(value as CompareView)}>
            {options.map((option) => (
              <DropdownMenu.RadioItem
                key={option.id}
                value={option.id}
                className="flex min-h-11 w-full cursor-pointer items-start gap-2 rounded-xl px-3 py-2 text-start outline-none select-none data-highlighted:bg-muted"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {option.label} <span className="font-normal text-muted-foreground">({compare.counts[option.id]})</span>
                  </span>
                  <span className="block text-xs leading-snug text-muted-foreground">{option.detail}</span>
                </span>
                <span className="mt-0.5 size-4 shrink-0">
                  <DropdownMenu.ItemIndicator>
                    <Check aria-hidden="true" className="size-4" />
                  </DropdownMenu.ItemIndicator>
                </span>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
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
  proposal,
  numbers,
  compare,
  onAddProposal,
  onUseProposal,
  onDiscardProposal,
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
  /** The itinerary the assistant chose, while it is not yet the visitor's own. */
  proposal: Stop[] | null;
  /** With both itineraries shown, the number of each stop in the combined itinerary. */
  numbers: Map<string, number> | null;
  /** Set while there is a proposal and itinerary of the visitor's own to set it against. */
  compare: Compare | null;
  /** Puts the proposed places after the visitor's own. */
  onAddProposal: () => void;
  /** Makes the proposal the whole itinerary. */
  onUseProposal: () => void;
  onDiscardProposal: () => void;
  /** Flies the map to a stop and opens its card. */
  onShow: (stop: Stop) => void;
  onRemove: (stop: Stop) => void;
  onClear: () => void;
  className?: string;
}) {
  if (proposal) {
    return (
      <div id={STRIP_ID} tabIndex={-1} className={cn(STRIP, STRIP_TALL, className)}>
        <div className="flex min-w-0 items-center gap-2">
          {compare ? <CompareMenu compare={compare} /> : null}
          <ol className="mil-rail mil-rail-quiet flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 max-sm:justify-center-safe sm:gap-1.5">
            {proposal.map((stop, i) => {
              const local = localOf(stop.localId);
              const number = numbers?.get(stop.id) ?? i + 1;
              return (
                <Fragment key={stop.id}>
                  {i > 0 ? <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-50 max-sm:hidden" /> : null}
                  <li className="shrink-0">
                    <button
                      type="button"
                      aria-label={`Tappa ${number}: mostra ${stop.name} sulla mappa`}
                      title={stop.name}
                      onClick={() => onShow(stop)}
                      className="mil-press flex cursor-pointer items-center gap-1 rounded-full p-1 select-none"
                      style={{ background: local.tint, color: local.ink }}
                    >
                      <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                        {number}
                      </span>
                      <span className="max-w-[11rem] truncate pr-2 pl-1 text-sm font-semibold max-sm:sr-only">{stop.name}</span>
                    </button>
                  </li>
                </Fragment>
              );
            })}
          </ol>
        </div>
        <div className="flex items-center gap-2">
          {compare ? null : <StripTitle label="Proposta dell’AI" count={proposal.length} />}
          <div className="ml-auto flex items-center gap-1.5 max-sm:flex-1 sm:gap-2">
            <button
              type="button"
              onClick={afterStripAction(onDiscardProposal)}
              className={cn(
                "mil-press mil-ghost h-10 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold select-none max-sm:flex-auto max-sm:px-2.5",
                HIT,
              )}
            >
              Scarta
            </button>
            {giro.stops.length > 0 ? (
              <>
                {/* On a phone the short labels have to do; the toast after each says what happened, with undo. */}
                <button
                  id={STRIP_MAIN}
                  type="button"
                  onClick={afterStripAction(onAddProposal)}
                  className={cn(
                    "mil-press mil-light inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background px-4 text-sm font-semibold whitespace-nowrap text-foreground select-none max-sm:flex-auto max-sm:px-2.5",
                    HIT,
                  )}
                >
                  Aggiungi<span className="max-sm:hidden">&nbsp;in coda</span>
                </button>
                <button
                  type="button"
                  onClick={afterStripAction(onUseProposal)}
                  className={cn(
                    "mil-press mil-ghost inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 px-4 text-sm font-semibold whitespace-nowrap select-none max-sm:flex-auto max-sm:px-2.5",
                    HIT,
                  )}
                >
                  Sostituisci<span className="max-sm:hidden">&nbsp;il mio</span>
                </button>
              </>
            ) : (
              <button
                id={STRIP_MAIN}
                type="button"
                onClick={afterStripAction(onAddProposal)}
                className={cn(
                  "mil-press mil-light inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background px-4 text-sm font-semibold whitespace-nowrap text-foreground select-none max-sm:flex-auto",
                  HIT,
                )}
              >
                Approva itinerario
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (giro.stops.length > 0) {
    return (
      <div id={STRIP_ID} tabIndex={-1} className={cn(STRIP, STRIP_TALL, className)}>
        <div className="flex min-w-0 items-center gap-2">
          {compare ? <CompareMenu compare={compare} /> : null}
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
          {compare ? null : <StripTitle label="Il tuo itinerario" count={giro.stops.length} />}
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
      {compare ? (
        <CompareMenu compare={compare} />
      ) : (
        <span className="shrink-0 text-sm font-semibold max-sm:sr-only">Il tuo itinerario</span>
      )}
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
