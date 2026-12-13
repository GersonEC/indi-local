"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter, useSelectedLayoutSegments } from "next/navigation";
import { AgentChat } from "@/components/agent/agent-chat";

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

export type MapRequest = { kind: "place" | "guide"; id: string; token: number };

type AssistantContextValue = {
  /** The request waiting for the map, if any. */
  request: MapRequest | null;
  /** The map took the request. Ignored if a newer one has arrived. */
  done: (token: number) => void;
};

const AssistantContext = createContext<AssistantContextValue>({ request: null, done: () => {} });

/** For the map: the request to apply, and how to say it was applied. */
export function useMapRequest(): AssistantContextValue {
  return useContext(AssistantContext);
}

export function MilanoAssistant({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [request, setRequest] = useState<MapRequest | null>(null);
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

  const value = useMemo(() => ({ request, done }), [request, done]);

  // The itinerary has no bar along the bottom, a guide's profile page does.
  const onProfile = page !== undefined && page !== "itinerary-1";

  return (
    <AssistantContext.Provider value={value}>
      {children}
      {city === "milano" ? (
        <AgentChat
          // The mobile booking bar sits along the bottom of a profile page.
          raised={onProfile}
          onViewOnMap={(id) => ask("place", id)}
          onShowGuide={(id) => ask("guide", id)}
        />
      ) : null}
    </AssistantContext.Provider>
  );
}
