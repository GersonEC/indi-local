"use client";

import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, ArrowRight, Check, ChevronDown, ChevronRight, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useSavedProfile } from "@/components/onboarding/saved";
import { cn } from "@/lib/utils";
import { useMapRequest } from "./assistant";
import { CategoryFilters } from "./category-filters";
import { CityMap, type MapFocus, type MapPadding, type Pin } from "./city-map";
import { countByCategory, inCategories, type CategoryId } from "./filters";
import { localOf, stopOf, useGiro, type Giro, type Stop } from "./giro";
import { formatKm, formatMinutes, ITINERARY_HREF } from "./itinerary";
import { AllPanel, Avatar, LocalPanel } from "./local-panel";
import { creators, type Creator } from "./milano";
import { travelOf } from "./plan";
import "./milano.css";

const TILTS = ["-4deg", "3deg", "-2deg", "4deg", "-3deg"];

const ALL: Stop[] = creators.flatMap((c) => c.places.map((place) => stopOf(c.id, place)));

const STOP_BY_ID = new Map(ALL.map((stop) => [stop.id, stop]));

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

const CITY: Stop[] = ALL.filter((s) => Math.abs(s.lat - 45.4642) < 0.08 && Math.abs(s.lng - 9.19) < 0.12);

/** With the chat open on a wide screen, the guide panel is on the left and the chat on the right, so the map keeps clear of both. */
function padding(width: number, chatOpen: boolean): MapPadding {
  if (width >= 768) {
    return chatOpen ? { topLeft: [500, 190], bottomRight: [480, 100] } : { topLeft: [40, 190], bottomRight: [440, 100] };
  }
  return { topLeft: [16, 180], bottomRight: [16, 440] };
}

export function MilanoLocals({ city }: { city: string }) {
  const isLocal = useSavedProfile()?.answers.role === "live";
  const title = isLocal ? `Chi racconta ${city} con te` : `Ecco i locals di ${city}`;
  const [localId, setLocalId] = useState<string | null>(null);
  const giro = useGiro();
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const local = localId ? localOf(localId) : null;
  // The filters narrow the places shown on the map, within the guide being looked at.
  const [categories, setCategories] = useState<CategoryId[]>([]);
  const inScope = useMemo(() => (local ? local.places.map((place) => stopOf(local.id, place)) : ALL), [local]);
  const visible = useMemo(() => inScope.filter((stop) => inCategories(stop.id, categories)), [inScope, categories]);
  const categoryCounts = useMemo(() => countByCategory(inScope.map((stop) => stop.id)), [inScope]);
  const toggleCategory = useCallback(
    (id: CategoryId) => setCategories((chosen) => (chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id])),
    [],
  );
  const clearCategories = useCallback(() => setCategories([]), []);
  const focused = focus ? (STOP_BY_ID.get(focus.id) ?? null) : null;
  const { request, done, choosing, chatOpen, preview: chosen, previewToken, clearPreview } = useMapRequest();
  // The assistant's itinerary is a proposal until it becomes the visitor's own;
  // from then on the map shows it as their itinerary, like any other.
  const planStops = useMemo(() => chosen?.flat() ?? [], [chosen]);
  const preview = chosen && !(giro.ready && planStops.every((stop) => giro.has(stop.id))) ? chosen : null;

  // With a proposal pending and places of their own saved, the visitor can look
  // at their own itinerary, the assistant's, or both on the map. Each new
  // proposal starts on the assistant's.
  const [view, setView] = useState<CompareView>("ai");
  const [seenToken, setSeenToken] = useState(previewToken);
  if (seenToken !== previewToken) {
    setSeenToken(previewToken);
    setView("ai");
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
                : CITY
        }
        padding={(width) => padding(width, chatOpen)}
        focus={focus}
        onClearFocus={clearFocus}
      />

      <div className="mil-float mil-in absolute inset-x-3 top-3 z-10 rounded-3xl bg-background px-3 py-2 md:top-4 md:right-auto md:left-4 md:max-w-[calc(100%-31.5rem)]">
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
        <CategoryFilters
          chosen={categories}
          counts={categoryCounts}
          shown={visible.length}
          onToggle={toggleCategory}
          onClear={clearCategories}
        />
      </div>

      <aside
        aria-label={local ? `Cosa propone ${local.name}` : "Tutte le proposte"}
        className={cn(
          "mil-float mil-drawer absolute z-20 flex flex-col overflow-hidden rounded-3xl bg-card max-md:inset-x-3 max-md:bottom-20 max-md:h-[44%] md:bottom-24 md:w-[29rem]",
          // The chat takes the right side while it is open, so the panel moves under the locals bar on the left.
          chatOpen ? "md:top-[12.75rem] md:left-4" : "md:top-4 md:right-4",
        )}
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

      <GiroStrip
        giro={giro}
        proposal={showPlan ? planStops : null}
        numbers={numbers}
        compare={compare}
        onAddProposal={() => giro.addMany(planStops)}
        onUseProposal={() => giro.replaceAll(planStops)}
        onDiscardProposal={clearPreview}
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

type Compare = {
  view: CompareView;
  onView: (view: CompareView) => void;
  counts: Record<CompareView, number>;
  ownTitle: string;
  planTitle: string;
};

/** A dropdown that switches the map between the visitor's itinerary, the assistant's, and both at once. */
function CompareMenu({ compare }: { compare: Compare }) {
  const [open, setOpen] = useState(false);
  const options: { id: CompareView; label: string; detail: string }[] = [
    { id: "mine", label: "Il mio", detail: compare.ownTitle },
    { id: "ai", label: "Proposta dell’AI", detail: compare.planTitle },
    { id: "both", label: "Entrambi", detail: "Il tuo tratteggiato, quello dell’AI continuo" },
  ];
  const current = options.find((option) => option.id === compare.view) ?? options[1];
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Confronta gli itinerari"
          className="mil-press mil-ghost inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white/10 pr-3 pl-4 text-sm font-semibold whitespace-nowrap select-none"
        >
          {current.label.replace("Proposta dell’AI", "AI")} ({compare.counts[compare.view]})
          <ChevronDown aria-hidden="true" className="size-4 opacity-70" />
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={12} className="w-72 gap-0.5 rounded-2xl p-1.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={compare.view === option.id}
            onClick={() => {
              compare.onView(option.id);
              setOpen(false);
            }}
            className="flex min-h-11 w-full cursor-pointer items-start gap-2 rounded-xl px-3 py-2 text-start select-none hover:bg-muted"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">
                {option.label} <span className="font-normal text-muted-foreground">({compare.counts[option.id]})</span>
              </span>
              <span className="block text-xs leading-snug text-muted-foreground">{option.detail}</span>
            </span>
            {compare.view === option.id ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : null}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function GiroStrip({
  giro,
  proposal,
  numbers,
  compare,
  onAddProposal,
  onUseProposal,
  onDiscardProposal,
}: {
  giro: Giro;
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
}) {
  if (proposal) {
    return (
      <div className="mil-float absolute bottom-3 left-3 right-[4.75rem] z-10 mx-auto flex max-w-[52rem] items-center gap-2 rounded-full bg-foreground py-2 pr-2 pl-5 text-background sm:gap-3 md:right-[5.5rem] md:left-4 md:bottom-4">
        {compare ? <CompareMenu compare={compare} /> : <span className="shrink-0 text-sm font-semibold max-sm:sr-only">Proposta dell’AI</span>}
        <ol className="mil-rail mil-rail-quiet flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 max-sm:-ml-3 sm:gap-1.5">
          {proposal.map((stop, i) => {
            const local = localOf(stop.localId);
            return (
              <Fragment key={stop.id}>
                {i > 0 ? <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 opacity-50 max-sm:hidden" /> : null}
                <li className="flex shrink-0 items-center gap-1 rounded-full p-1" style={{ background: local.tint, color: local.ink }}>
                  <span className="grid size-6 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
                    {numbers?.get(stop.id) ?? i + 1}
                  </span>
                  <span className="max-w-[11rem] truncate pr-2 pl-1 text-sm font-semibold max-sm:sr-only" title={stop.name}>
                    {stop.name}
                  </span>
                </li>
              </Fragment>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={onDiscardProposal}
          className="mil-press mil-ghost h-10 shrink-0 cursor-pointer rounded-full bg-white/10 px-4 text-sm font-semibold select-none"
        >
          Scarta
        </button>
        {giro.stops.length > 0 ? (
          <>
            <button
              type="button"
              onClick={onAddProposal}
              title="Aggiungi queste tappe dopo quelle del tuo itinerario"
              className="mil-press mil-light inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full bg-background px-4 text-sm font-semibold whitespace-nowrap text-foreground select-none"
            >
              Aggiungi
            </button>
            <button
              type="button"
              onClick={onUseProposal}
              title="Sostituisci il tuo itinerario con questo. Il precedente resta disponibile."
              className="mil-press mil-ghost inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full bg-white/10 px-4 text-sm font-semibold whitespace-nowrap select-none"
            >
              Sostituisci
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onAddProposal}
            className="mil-press mil-light inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full bg-background px-4 text-sm font-semibold whitespace-nowrap text-foreground select-none"
          >
            Approva itinerario
          </button>
        )}
      </div>
    );
  }
  const filled = giro.stops.length > 0;
  return (
    <div className="mil-float absolute bottom-3 left-3 right-[4.75rem] z-10 mx-auto flex max-w-[52rem] items-center gap-2 rounded-full bg-foreground py-2 pr-2 pl-5 text-background sm:gap-3 md:right-[5.5rem] md:left-4 md:bottom-4">
      {compare ? (
        <CompareMenu compare={compare} />
      ) : (
        <span className={cn("shrink-0 text-sm font-semibold", filled && "max-sm:sr-only")}>Il tuo itinerario</span>
      )}
      {filled ? (
        <>
          <ol className="mil-rail mil-rail-quiet flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1 max-sm:-ml-3 sm:gap-1.5">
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
          {giro.previous.length > 0 && !compare ? (
            <button
              type="button"
              onClick={giro.swapWithPrevious}
              title={`Scambia con l’itinerario precedente (${giro.previous.length} tappe)`}
              className="mil-press mil-ghost inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold select-none"
            >
              <ArrowLeftRight aria-hidden="true" className="size-4" />
              <span className="max-md:sr-only">Precedente</span>
            </button>
          ) : null}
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
