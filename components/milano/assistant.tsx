"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AgentChat } from "@/components/agent/agent-chat";
import { ITINERARY_PROMPT } from "@/components/agent/suggestions";
import { destinationById } from "@/components/destinations/catalog";
import { planTrip, prefsFromAnswers } from "@/components/destinations/plan";
import { loadSavedProfile } from "@/components/onboarding/saved";
import { track } from "@/lib/track";
import { cityData, cityHref, type CityData } from "./city-data";
import { stopOf, useGiro, type Stop } from "./giro";

/**
 * The assistant for the app: the map, the guides' profile pages and the
 * itinerary of a city. It lives in the layout above every page, so the
 * conversation survives moving between them, and also leaving them for the
 * list of cities, onboarding or the home page. Away from a map with the chat
 * the chat is hidden, not closed: its history, its connection and the
 * itinerary on the map are all still there when the visitor comes back.
 *
 * The cards in the chat ask the map to do something: highlight a place, or
 * open a guide. When the visitor is on the map the request is applied right
 * away. On any other page it is held while we go to the map, which applies it
 * as soon as it appears.
 *
 * The chat only runs on the maps its agent knows. Elsewhere the itinerary is
 * planned here, from the visitor's onboarding answers, and lands on the map
 * the same way the chat's does.
 */

/**
 * `?assistant=itinerary` on the map asks for an itinerary, which is where the
 * onboarding button sends the visitor. Only known values count; anything else
 * in the URL is ignored.
 */
const LAUNCH_PARAM = "assistant";
const LAUNCH_PROMPTS: Record<string, string> = { itinerary: ITINERARY_PROMPT };

/** How long the map shows the places being chosen before a planned itinerary lands. */
const CHOOSING_MS = 900;

export type MapRequest = { kind: "place" | "guide"; id: string; token: number };

type AssistantContextValue = {
  /** The request waiting for the map, if any. */
  request: MapRequest | null;
  /** The map took the request. Ignored if a newer one has arrived. */
  done: (token: number) => void;
  /** The assistant is choosing places for an itinerary: the map shows it thinking. */
  choosing: boolean;
  /** The chat panel is open, so on a wide screen the map keeps its own panel clear of it. */
  chatOpen: boolean;
  /** The itinerary the assistant chose, day by day, to draw on the map. Not the visitor's own itinerary. */
  preview: Stop[][] | null;
  /** Counts the itineraries chosen, and never resets, so the map frames each new one once. */
  previewToken: number;
  /** Takes the chosen itinerary off the map. */
  clearPreview: () => void;
  /** Proposes an itinerary on a map without the chat; null where the chat does it. */
  createPlan: (() => void) | null;
};

const AssistantContext = createContext<AssistantContextValue>({
  request: null,
  done: () => {},
  choosing: false,
  chatOpen: false,
  preview: null,
  previewToken: 0,
  clearPreview: () => {},
  createPlan: null,
});

/** For the map: the request to apply, and how to say it was applied. */
export function useMapRequest(): AssistantContextValue {
  return useContext(AssistantContext);
}

/** The itinerary a destination plans from the visitor's saved answers, as stops on its map. */
function plannedStops(city: CityData): Stop[][] {
  const destination = destinationById(city.slug);
  if (!destination) return [];
  const plan = planTrip(destination, prefsFromAnswers(loadSavedProfile()?.answers));
  const stops = new Map(city.creators.flatMap((c) => c.places.map((place) => [place.id, stopOf(c.id, place)] as const)));
  const days = plan.days.map((day) => day.stops.flatMap(({ poi }) => stops.get(poi.id) ?? []));
  track("itinerary_viewed", city.slug, { days: days.length, stops: days.flat().length, from: "map" });
  return days;
}

export function CityAssistant({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [request, setRequest] = useState<MapRequest | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [plan, setPlan] = useState<{ days: Stop[][] | null; token: number }>({ days: null, token: 0 });
  const count = useRef(0);
  // Under /cities: ["milano"] on the map, ["milano", "iris"] on a profile,
  // ["milano", "itinerario"] on the itinerary, [] on the list of cities.
  // Anywhere else in the app there is no city.
  const [section, ...segments] = usePathname().split("/").filter(Boolean);
  const [slug, page] = section === "cities" ? segments : [];
  const city = cityData(slug);
  // The map with the chat the visitor last had open. The chat is kept for it
  // while the visitor looks at anything else.
  const [chatCity, setChatCity] = useState<CityData | null>(null);
  if (city?.chat && chatCity?.slug !== city.slug) setChatCity(city);
  const away = chatCity !== null && city?.slug !== chatCity.slug;
  const mapHref = city ? cityHref(city.slug) : null;

  const ask = useCallback(
    (kind: MapRequest["kind"], id: string) => {
      count.current += 1;
      setRequest({ kind, id, token: count.current });
      if (mapHref && window.location.pathname.replace(/\/$/, "") !== mapHref) router.push(mapHref);
    },
    [router, mapHref],
  );

  const done = useCallback((token: number) => {
    setRequest((current) => (current?.token === token ? null : current));
  }, []);

  const { replaceAll } = useGiro(city?.slug ?? "");
  // An approved plan is already the visitor's choice, like the one asked for
  // from onboarding, so it becomes the itinerary right away. What was there
  // stays available as the previous itinerary.
  const showPlan = useCallback(
    (days: Stop[][], approved = false) => {
      setPlan((current) => ({ days, token: current.token + 1 }));
      if (approved) replaceAll(days.flat());
    },
    [replaceAll],
  );
  const clearPreview = useCallback(() => setPlan((current) => (current.days ? { ...current, days: null } : current)), []);

  const choosingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const planHere = useCallback(
    (approved: boolean) => {
      if (!city) return;
      clearTimeout(choosingTimer.current);
      setChoosing(true);
      choosingTimer.current = setTimeout(() => {
        setChoosing(false);
        const days = plannedStops(city);
        if (days.length) showPlan(days, approved);
      }, CHOOSING_MS);
    },
    [city, showPlan],
  );
  const createPlan = useMemo(() => (city && !city.chat ? () => planHere(false) : null), [city, planHere]);
  const launchPlan = useCallback(() => planHere(true), [planHere]);

  const value = useMemo(
    () => ({
      request,
      done,
      choosing: choosing && !away,
      chatOpen: chatOpen && !away,
      preview: plan.days,
      previewToken: plan.token,
      clearPreview,
      createPlan,
    }),
    [request, done, choosing, chatOpen, away, plan, clearPreview, createPlan],
  );

  return (
    <AssistantContext.Provider value={value}>
      {children}
      {chatCity ? (
        <div className={away ? "hidden" : "contents print:hidden"}>
          <Suspense fallback={null}>
            <Chat
              key={chatCity.slug}
              city={chatCity.slug}
              away={away}
              shown={plan.days}
              onViewOnMap={(id) => ask("place", id)}
              onShowGuide={(id) => ask("guide", id)}
              onChoosing={setChoosing}
              onPlan={showPlan}
              onOpenChange={setChatOpen}
            />
          </Suspense>
        </div>
      ) : city && page === undefined ? (
        <Suspense fallback={null}>
          <LaunchPlan onLaunch={launchPlan} />
        </Suspense>
      ) : null}
    </AssistantContext.Provider>
  );
}

type ChatProps = {
  city: string;
  /** The visitor is somewhere without this chat: it is hidden, and any voice session stops. */
  away: boolean;
  /** The itinerary the assistant has on the map, day by day. */
  shown: Stop[][] | null;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
  onChoosing: (choosing: boolean) => void;
  onPlan: (days: Stop[][], approved?: boolean) => void;
  onOpenChange: (open: boolean) => void;
};

/** The chat, with the message the URL asks it to start with, if any. */
function Chat({ city, away, shown, onViewOnMap, onShowGuide, onChoosing, onPlan, onOpenChange }: ChatProps) {
  const requested = LAUNCH_PROMPTS[useSearchParams().get(LAUNCH_PARAM) ?? ""];
  return (
    <AgentChat
      city={city}
      away={away}
      shown={shown}
      onViewOnMap={onViewOnMap}
      onShowGuide={onShowGuide}
      onChoosing={onChoosing}
      onPlan={onPlan}
      onOpenChange={onOpenChange}
      startWith={requested}
      // Take the parameter off the address, so reloading does not ask again.
      onStarted={() => window.history.replaceState(null, "", window.location.pathname)}
    />
  );
}

/** On a map without the chat, plans the itinerary the URL asks for, once. */
function LaunchPlan({ onLaunch }: { onLaunch: () => void }) {
  const asked = Object.hasOwn(LAUNCH_PROMPTS, useSearchParams().get(LAUNCH_PARAM) ?? "");
  const launched = useRef(false);
  useEffect(() => {
    if (!asked || launched.current) return;
    launched.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    onLaunch();
  }, [asked, onLaunch]);
  return null;
}
