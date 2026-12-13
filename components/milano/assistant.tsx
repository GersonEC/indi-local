"use client";

import { createContext, Suspense, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams, useSelectedLayoutSegments } from "next/navigation";
import { AgentChat } from "@/components/agent/agent-chat";
import { ITINERARY_PROMPT } from "@/components/agent/suggestions";
import { useGiro, type Stop } from "./giro";

/**
 * The assistant for every page under /cities/milano: the map, the guides'
 * profile pages and the itinerary. It lives in the cities layout, so the
 * conversation survives moving between them. Other cities do not get it.
 *
 * The cards in the chat ask the map to do something: highlight a place, or
 * open a guide. When the visitor is on the map the request is applied right
 * away. On any other page it is held while we go to the map, which applies it
 * as soon as it appears.
 */

const MAP_HREF = "/cities/milano";

/**
 * `?assistant=itinerary` on the map opens the chat and asks for an itinerary,
 * which is where the onboarding button sends the visitor. Only known values
 * count; anything else in the URL is ignored.
 */
const LAUNCH_PARAM = "assistant";
const LAUNCH_PROMPTS: Record<string, string> = { itinerary: ITINERARY_PROMPT };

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
};

const AssistantContext = createContext<AssistantContextValue>({
  request: null,
  done: () => {},
  choosing: false,
  chatOpen: false,
  preview: null,
  previewToken: 0,
  clearPreview: () => {},
});

/** For the map: the request to apply, and how to say it was applied. */
export function useMapRequest(): AssistantContextValue {
  return useContext(AssistantContext);
}

export function MilanoAssistant({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [request, setRequest] = useState<MapRequest | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [plan, setPlan] = useState<{ days: Stop[][] | null; token: number }>({ days: null, token: 0 });
  const count = useRef(0);
  // Under /cities: ["milano"] on the map, ["milano", "iris"] on a profile,
  // ["milano", "itinerary-1"] on the itinerary, [] on the list of cities.
  const [city, page] = useSelectedLayoutSegments();

  const ask = useCallback(
    (kind: MapRequest["kind"], id: string) => {
      count.current += 1;
      setRequest({ kind, id, token: count.current });
      if (window.location.pathname.replace(/\/$/, "") !== MAP_HREF) router.push(MAP_HREF);
    },
    [router],
  );

  const done = useCallback((token: number) => {
    setRequest((current) => (current?.token === token ? null : current));
  }, []);

  const { replaceAll } = useGiro();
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

  const value = useMemo(
    () => ({ request, done, choosing, chatOpen, preview: plan.days, previewToken: plan.token, clearPreview }),
    [request, done, choosing, chatOpen, plan, clearPreview],
  );

  // The itinerary has no bar along the bottom, a guide's profile page does.
  const onProfile = page !== undefined && page !== "itinerary-1";

  return (
    <AssistantContext.Provider value={value}>
      {children}
      {city === "milano" ? (
        <Suspense fallback={null}>
          <Chat
            // The mobile booking bar sits along the bottom of a profile page.
            raised={onProfile}
            onViewOnMap={(id) => ask("place", id)}
            onShowGuide={(id) => ask("guide", id)}
            onChoosing={setChoosing}
            onPlan={showPlan}
            onOpenChange={setChatOpen}
          />
        </Suspense>
      ) : null}
    </AssistantContext.Provider>
  );
}

type ChatProps = {
  raised: boolean;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
  onChoosing: (choosing: boolean) => void;
  onPlan: (days: Stop[][], approved?: boolean) => void;
  onOpenChange: (open: boolean) => void;
};

/** The chat, with the message the URL asks it to start with, if any. */
function Chat({ raised, onViewOnMap, onShowGuide, onChoosing, onPlan, onOpenChange }: ChatProps) {
  const requested = LAUNCH_PROMPTS[useSearchParams().get(LAUNCH_PARAM) ?? ""];
  return (
    <AgentChat
      raised={raised}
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
