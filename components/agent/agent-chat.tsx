"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { Minus, Pin, PinOff } from "lucide-react";
import { ChatBubble } from "@/components/agent/chat-bubble";
import { Composer } from "@/components/agent/composer";
import { stopSpeech } from "@/components/agent/speech";
import { CallView } from "@/components/agent/call-view";
import { type CallRecord, type CallTurn, type ChatMessage, chatReducer } from "@/components/agent/chat-state";
import { Messages } from "@/components/agent/messages";
import { SuggestionChips } from "@/components/agent/suggestion-chips";
import { suggestionsFor } from "@/components/agent/suggestions";
import { Button } from "@/components/ui/button";
import { sameStops, useGiro, type Stop } from "@/components/milano/giro";
import { categoriesOf } from "@/components/milano/filters";
import { editItinerary, placesOf } from "@/components/milano/edit-plan";
import { buildPlan, planFromPlaces, type Plan } from "@/components/milano/plan";
import { tripPreferences, type TripPreferences } from "@/components/milano/preferences";
import { searchGuides, searchPlaces, type PlaceHit } from "@/components/milano/search";
import { loadSavedProfile } from "@/components/onboarding/saved";
import { cn } from "@/lib/utils";
import {
  AGENT_SESSION_ENDPOINT,
  type AgentSessionFor,
  type AgentSessionMode,
} from "@/lib/elevenlabs-session";

/** How long "Thinking…" stays up when no reply has begun to arrive. */
const REPLY_TIMEOUT_MS = 45_000;
/** How long after typing a message its transcript counts as an echo of it. */
const ECHO_WINDOW_MS = 5_000;
const EMPTY_MESSAGES: ChatMessage[] = [];

type AgentChatProps = {
  /** The slug of the map the chat is on: its tools only see that map's places and guides. */
  city: string;
  /**
   * The visitor asked to see a place on the map. The chat has already
   * minimized itself by the time this runs.
   */
  onViewOnMap: (placeId: string) => void;
  /**
   * The visitor asked to see a guide's places on the map. The chat has
   * already minimized itself by the time this runs.
   */
  onShowGuide: (guideId: string) => void;
  /** The chat panel opened or went back to the bubble. */
  onOpenChange?: (open: boolean) => void;
  /** The assistant is choosing places for an itinerary, or has stopped. */
  onChoosing?: (choosing: boolean) => void;
  /** The itinerary the assistant chose, day by day, for the map. */
  /** `approved`: the visitor already chose this itinerary, so it is saved as theirs. */
  onPlan?: (days: Stop[][], approved?: boolean) => void;
  /** The visitor is on a page without this chat. It is hidden, and a voice conversation stops. */
  away?: boolean;
  /** The itinerary the assistant has on the map, day by day, which edits start from. */
  shown?: Stop[][] | null;
  /** A message to send as soon as the chat appears, e.g. from the onboarding button. */
  startWith?: string;
  /** The message in `startWith` has been sent, so it can be forgotten. */
  onStarted?: () => void;
};

/** What the chat keeps while a call is going. */
type ActiveCall = {
  /** Null until the call connects: a call nobody picked up is not written down. */
  connectedAt: number | null;
  conversationId: string | null;
  /** Disconnects still to come from the chat the call took over from, which are not the call ending. */
  ignore: number;
  turns: CallTurn[];
  findings: string[];
};

const CALL_SUMMARY_ENDPOINT = "/api/elevenlabs/summary";

/**
 * A tool that fails tells the agent so, in words it can pass on, instead of
 * leaving the conversation without an answer.
 */
function safely<P>(name: string, tool: (parameters: P) => Promise<string>) {
  return async (parameters: P) => {
    try {
      return await tool(parameters);
    } catch (error) {
      console.error(`The ${name} tool failed`, error);
      return JSON.stringify({ error: true, note: "That did not work on the visitor's device. Say so briefly and offer to try again." });
    }
  };
}

/** A place as the agent reads it in an itinerary. */
function describe(place: PlaceHit, number: number) {
  return {
    number,
    id: place.id,
    name: place.name,
    recommendedBy: place.localName,
    tagline: place.tagline,
    themes: categoriesOf(place.id),
  };
}

function describeStops(places: PlaceHit[]) {
  return places.map((place, i) => describe(place, i + 1));
}

/** Days of places, numbered 1, 2, 3... straight through, the way the map numbers them. */
function describeDays(days: PlaceHit[][]) {
  let number = 0;
  return days.map((places, i) => ({ day: i + 1, stops: places.map((place) => describe(place, ++number)) }));
}

/** A plan's days with each stop's number on the map, and what the agent needs to talk about it. */
function numberedDays(plan: Plan) {
  let number = 0;
  return plan.days.map((day) => ({
    day: day.day,
    stops: day.stops.map(({ place, slot }) => ({
      number: ++number,
      id: place.id,
      name: place.name,
      time: slot,
      recommendedBy: place.localName,
      tagline: place.tagline,
      themes: categoriesOf(place.id),
      bestTime: place.when,
      localTip: place.note,
    })),
  }));
}

/**
 * The assistant on the Milano pages: a bubble docked in the bottom right
 * corner that opens the conversation over the right side. Cards in the chat
 * can minimize it again and point at the map.
 */
export function AgentChat({
  city,
  onViewOnMap,
  onShowGuide,
  onChoosing,
  onPlan,
  onOpenChange,
  away = false,
  shown = null,
  startWith,
  onStarted,
}: AgentChatProps) {
  const [messages, dispatch] = useReducer(chatReducer, EMPTY_MESSAGES);
  const [thinking, setThinking] = useState(false);
  /** A voice call is going: from the moment it is dialled until it ends. */
  const [inCall, setInCall] = useState(false);
  /** The latest thing each side said on the call, for the call screen. */
  const [captions, setCaptions] = useState({ user: "", agent: "" });
  /** The call in progress. What is said on it goes here, and into the chat when it ends. */
  const callRef = useRef<ActiveCall | null>(null);
  /**
   * False while the panel is minimized to the chat bubble, which is how it
   * starts. A message waiting to be sent goes out from the hidden panel: the
   * itinerary it asks for lands on the map.
   */
  const [open, setOpen] = useState(false);
  /** The visitor already chose the AI itinerary, so the chat shows it being made instead of the default welcome. */
  const [launching, setLaunching] = useState(Boolean(startWith));
  // The itinerary is on its way until it arrives; if it never does, stop waiting.
  useEffect(() => {
    if (!launching) return;
    const timer = setTimeout(() => setLaunching(false), LAUNCH_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [launching]);
  /** A pinned chat stays open: nothing minimizes it, not even View on map. */
  const [pinned, setPinned] = useState(false);
  const pinnedRef = useRef(pinned);
  useEffect(() => {
    pinnedRef.current = pinned;
  });
  function minimize() {
    if (!pinned) setOpen(false);
  }
  const thinkingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typed = useRef({ text: "", sentAt: 0 });
  const typedCount = useRef(0);
  /** The reply whose parts are arriving, for parts that carry no id. */
  const openReply = useRef<string | null>(null);

  useEffect(() => () => clearTimeout(thinkingTimer.current ?? undefined), []);

  function showThinking() {
    clearTimeout(thinkingTimer.current ?? undefined);
    thinkingTimer.current = setTimeout(
      () => setThinking(false),
      REPLY_TIMEOUT_MS,
    );
    setThinking(true);
  }

  function hideThinking() {
    clearTimeout(thinkingTimer.current ?? undefined);
    thinkingTimer.current = null;
    setThinking(false);
  }

  function addNotice(text: string) {
    dispatch({
      type: "message",
      id: `notice-${Date.now()}`,
      role: "notice",
      text,
      at: Date.now(),
    });
  }

  /**
   * The agent's `search_places` client tool (generative UI): the agent calls
   * it with keywords, and optionally a local, drawn from the visitor's
   * question. We search the places on the map, render them as cards in the
   * transcript, and return the details for the agent to talk about.
   */
  const searchPlacesTool = useCallback(
    async (parameters: { query?: string; local?: string; limit?: number }) => {
      const places = searchPlaces({
        city,
        query: parameters?.query,
        local: parameters?.local,
        limit: parameters?.limit,
      });
      if (places.length === 0) {
        return JSON.stringify({
          count: 0,
          note: "No place on the map matches. Say so, and try other keywords or ask what the visitor likes.",
        });
      }
      dispatch({
        type: "show-places",
        id: `places-${Date.now()}`,
        places,
        at: Date.now(),
      });
      callRef.current?.findings.push(
        `${parameters?.query?.trim() ? `Places for “${parameters.query.trim()}”` : "Places"}: ${places.map((place) => place.name).join(", ")}.`,
      );
      return JSON.stringify({
        count: places.length,
        note: "Cards for these places are on the visitor's screen with a View on map button. Do not read every detail out; say which fit and why.",
        places: places.map((place) => ({
          name: place.name,
          recommendedBy: place.localName,
          theme: place.theme,
          tagline: place.tagline,
          description: place.body,
          bestTime: place.when,
          localTip: place.note,
        })),
      });
    },
    [city],
  );

  /**
   * The agent's `search_guides` client tool: the guides, who are the locals
   * behind the profile pages. Same shape as `search_places`.
   */
  const searchGuidesTool = useCallback(
    async (parameters: { query?: string; limit?: number }) => {
      const guides = searchGuides({
        city,
        query: parameters?.query,
        limit: parameters?.limit,
      });
      if (guides.length === 0) {
        return JSON.stringify({
          count: 0,
          note: "No guide matches. Say so, and offer to list all five guides.",
        });
      }
      dispatch({
        type: "show-guides",
        id: `guides-${Date.now()}`,
        guides,
        at: Date.now(),
      });
      callRef.current?.findings.push(`Guides: ${guides.map((guide) => guide.name).join(", ")}.`);
      return JSON.stringify({
        count: guides.length,
        note: "A bubble for each of these guides is on the visitor's screen; they click one to see its details. Do not read every detail out; say who stands out and why.",
        guides: guides.map((guide) => ({
          name: guide.name,
          knownFor: guide.theme,
          neighbourhood: guide.area,
          yearsInMilano: guide.years,
          languages: guide.languages,
          rating: guide.rating,
          reviews: guide.reviews,
          meetings: guide.meetings,
          verified: guide.verified,
          price: guide.price,
          about: guide.bio,
        })),
      });
    },
    [city],
  );

  const planRef = useRef(onPlan);
  /** The itinerary asked for up front, from onboarding, is already the visitor's decision. */
  const approveFirstPlan = useRef(Boolean(startWith));
  useEffect(() => {
    planRef.current = onPlan;
  });
  /**
   * What the visitor saved in onboarding that helps plan: interests, days,
   * pace. Read here, on the visitor's own device, and never sent to the
   * agent; the tool result only says which interests the plan used.
   */
  const getSavedPreferences = useCallback(
    async (): Promise<TripPreferences | null> => tripPreferences(loadSavedProfile()?.answers),
    [],
  );

  /**
   * The agent's `create_itinerary` client tool: builds a day-by-day plan from
   * the places on the map. What the visitor asked for wins; what they did not
   * say comes from their saved interests.
   */
  // What the tools below read when they run: the visitor's saved itinerary and
  // the one the assistant has on the map, as they are now rather than when
  // the tools were handed to the conversation.
  const giro = useGiro(city);
  const savedRef = useRef(giro.stops);
  const shownRef = useRef(shown);
  useEffect(() => {
    savedRef.current = giro.stops;
    shownRef.current = shown;
  });

  /** The itinerary the visitor is looking at, which edits start from, and whether it is theirs already. */
  const currentItinerary = useCallback((): { kind: "saved" | "proposal"; days: Stop[][] } | null => {
    const saved = savedRef.current;
    const proposal = shownRef.current;
    if (proposal && proposal.flat().length > 0) {
      if (sameStops(proposal.flat(), saved)) return { kind: "saved", days: proposal };
      // A proposal whose places are all saved has been kept already.
      if (!proposal.flat().every((stop) => saved.some((own) => own.id === stop.id))) return { kind: "proposal", days: proposal };
    }
    return saved.length > 0 ? { kind: "saved", days: [saved] } : null;
  }, []);

  /** Puts an itinerary on the map, and steps the chat aside so the visitor can see it. */
  const presentPlan = useCallback(
    (plan: Plan, approved: boolean, notice: string) => {
      // On a call the call's findings say it; the chat is not written to until it ends.
      if (!callRef.current) dispatch({ type: "message", id: `plan-${Date.now()}`, role: "notice", text: notice, at: Date.now() });
      callRef.current?.findings.push(
        `${notice.replace(/\.$/, "")}${approved ? "" : ", not saved yet"}.`.replace(/^./, (letter) => letter.toUpperCase()),
      );
      // The itinerary lives on the map, in its panel and the bar along the bottom,
      // so the chat steps aside to leave them in view.
      if (!pinnedRef.current) setOpen(false);
      setLaunching(false);
      planRef.current?.(
        plan.days.map((day) => day.stops.map(({ stop }) => stop)),
        approved,
      );
    },
    [],
  );

  /**
   * The agent's `create_itinerary` client tool: builds a day-by-day plan from
   * the places on the map. What the visitor asked for wins; what they did not
   * say comes from their saved interests.
   */
  const createItineraryTool = useCallback(
    async (parameters: {
      interests?: string;
      days?: number;
      pace?: string;
      stopsPerDay?: number;
      local?: string;
    }) => {
      const saved = await getSavedPreferences();
      const plan = buildPlan(
        city,
        {
          interests: parameters?.interests,
          days:
            typeof parameters?.days === "number" ? parameters.days : undefined,
          pace: parameters?.pace,
          stopsPerDay:
            typeof parameters?.stopsPerDay === "number" ? parameters.stopsPerDay : undefined,
          local: parameters?.local,
        },
        saved,
      );
      if (plan.stops.length === 0) {
        setLaunching(false);
        return JSON.stringify({
          count: 0,
          note: "No itinerary could be built from the places on the map. Say so and ask what the visitor likes.",
        });
      }
      const stops = `${plan.stops.length} ${plan.stops.length === 1 ? "stop" : "stops"}`;
      const days = plan.days.length > 1 ? `${plan.days.length} days, ` : "";
      const approved = approveFirstPlan.current;
      approveFirstPlan.current = false;
      presentPlan(plan, approved, `Your itinerary is on the map: ${days}${stops}.`);
      const asked =
        typeof parameters?.days === "number"
          ? Math.min(Math.max(Math.round(parameters.days), 1), 4)
          : null;
      return JSON.stringify({
        days: plan.days.length,
        stops: plan.stops.length,
        travelBetweenStops: {
          km: Math.round(plan.travel.km * 10) / 10,
          minutes: plan.travel.minutes,
        },
        basedOn: plan.basedOn,
        basedOnSavedInterests: plan.fromProfile,
        matchedWhatWasAsked: plan.matched,
        savedAsTheirItinerary: approved,
        note:
          (approved
            ? "The visitor asked for this itinerary themselves, so it is already saved as their itinerary. The chat has closed so they can see it on the map, with the stops listed day by day in a panel beside it. Do not mention any buttons. Do not repeat the interests or list the places. Reply with one short sentence saying it is saved and on the map, and invite changes such as fewer stops, another guide or another theme."
            : "The chat has closed so the visitor can see the itinerary on the map, with the stops listed day by day in a panel beside it. The bar along the bottom of the map lets them keep it: Approva itinerario when they have nothing saved yet, otherwise Aggiungi, which puts these after what they saved, or Sostituisci, which replaces it. Nothing changes until they press one. Do not repeat the interests or list the places. Reply with one short sentence that invites changes, such as fewer stops, another guide or another theme.") +
          " The stops are numbered as the visitor sees them, so when they say \"stop 3\" they mean number 3 below. To change one stop, call edit_itinerary rather than making the whole itinerary again." +
          (plan.matched
            ? ""
            : " Nothing on the map matched exactly, so say these are highlights and ask what they would like instead.") +
          (asked !== null && plan.days.length < asked
            ? ` The map only had enough matching places for ${plan.days.length} day${plan.days.length === 1 ? "" : "s"}; say so.`
            : ""),
        plan: numberedDays(plan),
      });
    },
    [city, getSavedPreferences, presentPlan],
  );

  /**
   * The agent's `get_my_itinerary` client tool: what the visitor has saved,
   * and the itinerary on the map that they have not saved yet, with the
   * numbers they see on the map.
   */
  const getMyItineraryTool = useCallback(async () => {
    const saved = savedRef.current;
    const current = currentItinerary();
    const proposal = current?.kind === "proposal" ? current.days : null;
    if (!current) {
      return JSON.stringify({
        savedStops: 0,
        note: "The visitor has no itinerary yet, saved or on the map. Offer to create one with create_itinerary.",
      });
    }
    return JSON.stringify({
      savedStops: saved.length,
      saved: describeStops(placesOf([saved])[0] ?? []),
      proposalOnTheMap: proposal ? describeDays(placesOf(proposal)) : null,
      note: proposal
        ? "The visitor has an itinerary from you on the map that they have not saved yet; edit_itinerary changes that one. The numbers are the ones on the map."
        : "This is the itinerary the visitor saved; edit_itinerary changes it. The numbers are the ones on the map and in the bar at the bottom.",
    });
  }, [currentItinerary]);

  /**
   * The agent's `edit_itinerary` client tool: takes stops out, swaps them for
   * similar places, or adds one, on the itinerary the visitor is looking at.
   * Everything else stays as it was.
   */
  const editItineraryTool = useCallback(
    async (parameters: { remove?: string; replace?: string; add?: string; like?: string; trim?: number }) => {
      const current = currentItinerary();
      if (!current) {
        return JSON.stringify({
          changed: false,
          note: "There is no itinerary to change yet. Offer to create one with create_itinerary.",
        });
      }
      const edit = editItinerary(placesOf(current.days), {
        remove: String(parameters?.remove ?? ""),
        replace: String(parameters?.replace ?? ""),
        add: String(parameters?.add ?? ""),
        like: String(parameters?.like ?? ""),
        trim: typeof parameters?.trim === "number" ? parameters.trim : undefined,
      });
      const changes = edit.removed.length + edit.swapped.length + edit.added.length;
      if (changes === 0 || edit.days.length === 0) {
        return JSON.stringify({
          changed: false,
          problems: edit.problems,
          note: "Nothing was changed. Tell the visitor why in one sentence and offer what you can do instead.",
        });
      }
      const plan = planFromPlaces(city, edit.days);
      const saved = current.kind === "saved";
      const parts = [
        ...edit.removed.map((place) => `removed ${place.name}`),
        ...edit.swapped.map((swap) => `${swap.out.name} is now ${swap.in.name}`),
        ...edit.added.map((place) => `added ${place.name}`),
      ];
      const notice = `${saved ? "Your itinerary was updated" : "The itinerary was updated"}: ${parts.join(", ")}.`;
      presentPlan(plan, saved, notice);
      return JSON.stringify({
        changed: true,
        removed: edit.removed.map((place) => place.name),
        swapped: edit.swapped.map((swap) => ({ was: swap.out.name, now: swap.in.name, because: "similar themes, close by" })),
        added: edit.added.map((place) => place.name),
        problems: edit.problems,
        stops: plan.stops.length,
        travelBetweenStops: { km: Math.round(plan.travel.km * 10) / 10, minutes: plan.travel.minutes },
        updatedTheirSavedItinerary: saved,
        note:
          (saved
            ? "This changed the itinerary the visitor saved. The one before is kept: Precedente on the map brings it back. "
            : "This changed the itinerary on the map that they have not saved yet; the bar at the bottom lets them keep it. ") +
          "The chat has closed so they can see it on the map. The stops are renumbered from 1 as listed below. Say in one short sentence what changed, using place names, and mention anything in problems.",
        plan: numberedDays(plan),
      });
    },
    [city, currentItinerary, presentPlan],
  );

  // The map moves its own panel aside while the chat is open.
  useEffect(() => {
    onOpenChange?.(open);
    return () => onOpenChange?.(false);
  }, [open, onOpenChange]);

  /**
   * The call is over: write it into the chat as a passage with its findings
   * and transcript, then fetch ElevenLabs' written summary to put at its head.
   */
  function endCall(endedBy: CallRecord["endedBy"]) {
    const call = callRef.current;
    callRef.current = null;
    setInCall(false);
    setCaptions({ user: "", agent: "" });
    // A call that never connected has nothing to write down.
    if (!call || call.connectedAt === null) return;
    const id = `call-${call.connectedAt}`;
    const conversationId = call.conversationId;
    dispatch({
      type: "call",
      id,
      at: Date.now(),
      call: {
        startedAt: call.connectedAt,
        endedAt: Date.now(),
        turns: call.turns,
        findings: call.findings,
        endedBy,
        summary: null,
        summaryPending: Boolean(conversationId) && call.turns.length > 0,
      },
    });
    if (!conversationId || call.turns.length === 0) return;
    void fetch(CALL_SUMMARY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId }),
    })
      .then((response) => (response.ok ? (response.json() as Promise<{ summary: string | null }>) : { summary: null }))
      .catch(() => ({ summary: null }))
      .then(({ summary }) => dispatch({ type: "call-summary", id, summary }));
  }

  function viewOnMap(placeId: string) {
    // On a wide screen the chat sits beside the map, whose view already leaves
    // room for it, so it stays open. On a phone it covers the map, so it steps aside.
    if (!window.matchMedia("(min-width: 768px)").matches) minimize();
    onViewOnMap(placeId);
  }

  function showGuide(guideId: string) {
    // The map's guide panel moves to the left of the chat on a wide screen.
    if (!window.matchMedia("(min-width: 768px)").matches) minimize();
    onShowGuide(guideId);
  }

  return (
    <ConversationProvider
      clientTools={{
        search_places: searchPlacesTool,
        search_guides: searchGuidesTool,
        create_itinerary: createItineraryTool,
        get_my_itinerary: (parameters: Record<string, never>) => safely("get_my_itinerary", getMyItineraryTool)(parameters),
        edit_itinerary: (parameters: Parameters<typeof editItineraryTool>[0]) => safely("edit_itinerary", editItineraryTool)(parameters),
      }}
      onConnect={({ conversationId }) => {
        const call = callRef.current;
        if (!call) return;
        call.connectedAt = Date.now();
        call.conversationId = conversationId;
      }}
      onMessage={({ message, role, event_id, response_id }) => {
        // On a call, what is said is kept for the passage written when it ends.
        const call = callRef.current;
        if (call) {
          const text = message.trim();
          if (text) {
            call.turns.push({ role: role === "agent" ? "agent" : "user", text, at: Date.now() });
            setCaptions((current) => (role === "agent" ? { ...current, agent: text } : { user: text, agent: "" }));
          }
          if (role === "agent") hideThinking();
          return;
        }
        if (role === "agent") {
          dispatch({
            type: "reply-final",
            id: response_id,
            fallbackId: `agent-${event_id}`,
            text: message,
            at: Date.now(),
          });
          hideThinking();
          return;
        }
        // A typed message is already on screen, so skip the server's echo.
        const echoed =
          Date.now() - typed.current.sentAt < ECHO_WINDOW_MS &&
          typed.current.text.trim() === message.trim();
        if (echoed) return;
        dispatch({
          type: "message",
          id: `user-${event_id}`,
          role: "user",
          text: message,
          at: Date.now(),
        });
        showThinking();
      }}
      onAgentChatResponsePart={({ type, text, response_id, event_id }) => {
        // On a call the words go into the call's own transcript instead.
        if (callRef.current) return;
        // Parts arrive as start, deltas, then stop, so the reply a part belongs
        // to is still the open one when it carries no id.
        const id = response_id ?? openReply.current ?? `agent-${event_id}`;
        if (type === "start") {
          openReply.current = id;
          dispatch({ type: "reply-start", id, at: Date.now() });
        } else if (type === "delta") {
          dispatch({ type: "reply-delta", id, text, at: Date.now() });
          hideThinking();
        } else {
          openReply.current = null;
          dispatch({ type: "reply-end", id });
        }
      }}
      onAgentResponseCorrection={({
        original_agent_response,
        corrected_agent_response,
      }) => {
        dispatch({
          type: "reply-correction",
          original: original_agent_response,
          corrected: corrected_agent_response,
        });
      }}
      onDisconnect={(details) => {
        hideThinking();
        const call = callRef.current;
        if (call) {
          if (call.ignore > 0) {
            call.ignore -= 1;
            return;
          }
          endCall(details.reason === "user" ? "user" : details.reason === "agent" ? "agent" : "dropped");
          return;
        }
        if (details.reason === "user") {
          addNotice("Conversation ended.");
        } else if (details.reason === "agent") {
          addNotice("The agent ended the conversation.");
        } else {
          addNotice(
            details.message
              ? `The connection dropped: ${details.message}`
              : "The connection dropped.",
          );
        }
      }}
    >
      {/* The panel stays mounted while minimized, so the session and the
          transcript survive the round trip to the bubble and back. */}
      <div className={open ? "contents" : "hidden"}>
        <AgentChatPanel
          messages={messages}
          thinking={thinking}
          onMinimize={minimize}
          pinned={pinned}
          onTogglePin={() => setPinned((current) => !current)}
          onViewOnMap={viewOnMap}
          onShowGuide={showGuide}
          startWith={startWith}
          onStarted={onStarted}
          preferences={getSavedPreferences}
          launching={launching && messages.length === 0}
          working={launching}
          away={away}
          captions={captions}
          onCallStart={(replacingChat) => {
            callRef.current = { connectedAt: null, conversationId: null, ignore: replacingChat ? 1 : 0, turns: [], findings: [] };
            setCaptions({ user: "", agent: "" });
            setInCall(true);
          }}
          onCallFailed={() => {
            callRef.current = null;
            setInCall(false);
          }}
          onLaunch={() => {
            // A fresh request from onboarding is the visitor's own decision again.
            approveFirstPlan.current = true;
            setLaunching(true);
          }}
          onChoosing={onChoosing}
          onUserMessage={(text, hidden) => {
            typed.current = { text, sentAt: Date.now() };
            typedCount.current += 1;
            // A message the visitor did not type, like the onboarding button's
            // request, is sent but not shown as theirs.
            if (!hidden) {
              dispatch({
                type: "message",
                id: `typed-${typedCount.current}`,
                role: "user",
                text,
                at: Date.now(),
              });
            }
            showThinking();
          }}
        />
      </div>
      {!open && <ChatBubble onOpen={() => setOpen(true)} inCall={inCall} />}
    </ConversationProvider>
  );
}

/** A typed request that the assistant will answer with an itinerary. */
/** How long to wait for an itinerary asked for from another page before showing the chat as it is. */
const LAUNCH_TIMEOUT_MS = 30_000;

const ASKS_FOR_PLAN = /itinerar|\bplan\b|\btrip\b|\broute\b|day out/i;

type AgentChatPanelProps = {
  messages: ChatMessage[];
  thinking: boolean;
  /** Hides the panel and shows the floating chat bubble. */
  onMinimize: () => void;
  /** The chat is pinned open, so it cannot be minimized until it is unpinned. */
  pinned: boolean;
  onTogglePin: () => void;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
  /** A message to send once, as soon as the panel is up. */
  startWith?: string;
  onStarted?: () => void;
  /** An itinerary is being made for a visitor who asked for it up front, and there is nothing else in the chat yet. */
  launching: boolean;
  /** An itinerary is being made for a visitor who asked for it up front. */
  working: boolean;
  /** The chat is hidden because the visitor is on another page. */
  away: boolean;
  /** The latest thing each side said on the call. */
  captions: { user: string; agent: string };
  /** A call is being dialled. `replacingChat`: a chat connection is being closed for it. */
  onCallStart: (replacingChat: boolean) => void;
  /** The call could not be started. */
  onCallFailed: () => void;
  /** A request from another page has been taken up. */
  onLaunch: () => void;
  /** Tells the map whether the assistant is choosing places, so it can show it. */
  onChoosing?: (choosing: boolean) => void;
  /** Their saved planning details, to suggest an itinerary from them. */
  preferences: () => Promise<TripPreferences | null>;
  /** `hidden` messages go to the agent without appearing as the visitor's. */
  onUserMessage: (text: string, hidden?: boolean) => void;
};

function AgentChatPanel({
  messages,
  thinking,
  onMinimize,
  pinned,
  onTogglePin,
  onViewOnMap,
  onShowGuide,
  startWith,
  onStarted,
  launching,
  working,
  away,
  captions,
  onCallStart,
  onCallFailed,
  onLaunch,
  onChoosing,
  preferences,
  onUserMessage,
}: AgentChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What the live conversation is: chat, voice, or none yet. */
  const [sessionKind, setSessionKind] = useState<AgentSessionMode | null>(null);
  /** A voice session is either the mic button's (it stays in the chat) or a call (its own screen). */
  const [voiceMode, setVoiceMode] = useState<"mic" | "call">("mic");
  /** Whether the visitor saved interests, which the itinerary suggestion words differently. */
  const [hasSavedInterests, setHasSavedInterests] = useState(false);
  /** A typed message waiting for its chat connection to finish. */
  const pending = useRef<string | null>(null);
  /** The waiting message is not the visitor's own, so it is not shown or put back in the draft. */
  const pendingHidden = useRef(false);

  const { status, message: statusMessage } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const { isMuted, setMuted } = useConversationInput();
  const { startSession, endSession, sendUserMessage, sendUserActivity, setVolume } =
    useConversationControls();

  useEffect(() => {
    let live = true;
    preferences().then((saved) => {
      if (live) setHasSavedInterests(saved !== null);
    });
    return () => {
      live = false;
    };
  }, [preferences]);

  const isConnected = status === "connected";
  const isBusy = starting || status === "connecting";
  const problem = error ?? (status === "error" ? statusMessage : null);

  // The assistant is choosing places from the moment an itinerary is asked
  // for until the itinerary arrives, so the map can show it working.
  const lastMessage = messages[messages.length - 1];
  const choosing =
    !problem &&
    (working ||
      (thinking && isConnected && lastMessage?.role === "user" && ASKS_FOR_PLAN.test(lastMessage.text)));
  useEffect(() => {
    onChoosing?.(choosing);
    return () => onChoosing?.(false);
  }, [choosing, onChoosing]);

  // The conversation only starts with the first message or the microphone, so
  // before that the panel is ready rather than disconnected.
  const statusLabel =
    status === "error"
      ? "Connection failed"
      : !isConnected
        ? isBusy
          ? "Connecting"
          : sessionKind === "voice"
            ? "Ready. Send a message or call India"
            : sessionKind
              ? "Not connected"
              : "Ready. Send a message to start"
        : sessionKind === "voice"
          ? isMuted
            ? "Microphone muted"
            : isSpeaking
              ? "Speaking"
              : "Listening"
          : "Connected";
  const statusColor =
    status === "error"
      ? "bg-destructive"
      : isConnected
        ? "bg-emerald-500"
        : isBusy
          ? "bg-amber-500"
          : "bg-muted-foreground/40";

  // The first message of a chat waits for the connection, then goes out.
  useEffect(() => {
    if (status !== "connected" || !pending.current) return;
    const text = pending.current;
    pending.current = null;
    onUserMessage(text, pendingHidden.current);
    pendingHidden.current = false;
    sendUserMessage(text);
  }, [status, onUserMessage, sendUserMessage]);

  // A message that never made it onto a connection goes back in the draft.
  useEffect(() => {
    if (!pending.current) return;
    // The connection can pass through "disconnected" on its way up, so a
    // message that is not the visitor's own waits for a real failure.
    if (status === "error" || (status === "disconnected" && !pendingHidden.current)) {
      if (!pendingHidden.current) setDraft(pending.current);
      pending.current = null;
      pendingHidden.current = false;
    }
  }, [status]);

  async function fetchSession<T extends AgentSessionMode>(
    mode: T,
  ): Promise<AgentSessionFor<T>> {
    const response = await fetch(AGENT_SESSION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(
        body?.error ?? `The server answered with ${response.status}.`,
      );
    }
    return (await response.json()) as AgentSessionFor<T>;
  }

  async function startChatSession() {
    setError(null);
    setStarting(true);
    try {
      const session = await fetchSession("chat");
      setSessionKind("chat");
      startSession({ signedUrl: session.signedUrl, textOnly: true });
    } catch (caught) {
      if (pending.current) {
        if (!pendingHidden.current) setDraft(pending.current);
        pending.current = null;
        pendingHidden.current = false;
      }
      setError(
        caught instanceof Error
          ? caught.message
          : "The conversation could not be started.",
      );
    } finally {
      setStarting(false);
    }
  }

  /** Asks for the microphone up front, so a declined prompt fails cleanly. */
  async function requestMicrophone() {
    if (!navigator.mediaDevices) {
      throw new Error(
        "Voice mode needs a secure page: use https or localhost.",
      );
    }
    const stream = await navigator.mediaDevices
      .getUserMedia({ audio: true })
      .catch(() => {
        throw new Error(
          "Microphone access was declined. Allow it in your browser, or keep chatting.",
        );
      });
    // The SDK opens its own microphone, so release this one.
    for (const track of stream.getTracks()) track.stop();
  }

  async function startVoiceSession(asCall: boolean) {
    setError(null);
    setStarting(true);
    setVoiceMode(asCall ? "call" : "mic");
    stopSpeech();
    if (asCall) onCallStart(false);
    try {
      setSessionKind("voice");
      await requestMicrophone();
      const session = await fetchSession("voice");
      startSession({ conversationToken: session.conversationToken });
    } catch (caught) {
      if (asCall) onCallFailed();
      setError(
        caught instanceof Error
          ? caught.message
          : "The conversation could not be started.",
      );
    } finally {
      setStarting(false);
    }
  }

  /** Ends a live chat and opens a voice conversation in its place. */
  async function switchToVoice(asCall: boolean) {
    setError(null);
    setStarting(true);
    try {
      // Ask for the microphone first, so a decline leaves the chat untouched.
      await requestMicrophone();
      setVoiceMode(asCall ? "call" : "mic");
      stopSpeech();
      if (asCall) onCallStart(true);
      setSessionKind("voice");
      endSession();
      const session = await fetchSession("voice");
      startSession({ conversationToken: session.conversationToken });
    } catch (caught) {
      if (asCall) onCallFailed();
      setError(
        caught instanceof Error
          ? caught.message
          : "Voice could not be started.",
      );
    } finally {
      setStarting(false);
    }
  }

  /** The call button: dials, or takes a typed chat over onto a call. */
  function handleCallPress() {
    if (isBusy || callPhase) return;
    if (isConnected) void switchToVoice(true);
    else void startVoiceSession(true);
  }

  /** The mic button: starts a voice conversation in the chat, then mutes and unmutes it. */
  function handleMicPress() {
    if (isBusy || callPhase) return;
    if (isConnected && sessionKind === "voice") {
      setMuted(!isMuted);
    } else if (isConnected) {
      void switchToVoice(false);
    } else {
      void startVoiceSession(false);
    }
  }

  /** Hangs up, or cancels a call nobody has picked up yet. */
  function handleEndCall() {
    if (!isConnected) onCallFailed();
    endSession();
  }

  // With the mic, India answers in writing and the visitor taps a reply to
  // hear it; on a call India speaks.
  useEffect(() => {
    if (isConnected && sessionKind === "voice") setVolume({ volume: voiceMode === "call" ? 1 : 0 });
  }, [isConnected, sessionKind, voiceMode, setVolume]);

  // A call whose connection fails has not ended: it never began.
  useEffect(() => {
    if (status === "error" && sessionKind === "voice" && voiceMode === "call") onCallFailed();
  }, [status, sessionKind, voiceMode, onCallFailed]);

  function handleDraftChange(value: string) {
    setDraft(value);
    // Typing counts as activity, so a voice agent waits instead of butting in.
    if (isConnected && sessionKind === "voice") sendUserActivity();
  }

  function handleSend(text: string, hidden = false) {
    if (isBusy) return;
    if (isConnected) {
      onUserMessage(text, hidden);
      sendUserMessage(text);
      if (!hidden) setDraft("");
      return;
    }
    // Chat is the default: the first message connects, then goes out.
    pending.current = text;
    pendingHidden.current = hidden;
    if (!hidden) setDraft("");
    void startChatSession();
  }

  // A message handed over by another page (the onboarding button) goes out
  // once, as if the visitor had typed it.
  const started = useRef(false);
  useEffect(() => {
    // The address is cleaned once the request is taken up, which makes the
    // next request from another page new again.
    if (!startWith) started.current = false;
    if (!startWith || started.current) return;
    started.current = true;
    onStarted?.();
    onLaunch();
    handleSend(startWith, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [startWith]);

  // A voice conversation does not carry on, with the microphone open, behind
  // a page that has no chat.
  useEffect(() => {
    if (away && sessionKind === "voice" && isConnected) endSession();
  }, [away, sessionKind, isConnected, endSession]);

  function handleCancel() {
    if (pending.current) {
      setDraft(pending.current);
      pending.current = null;
    }
    endSession();
  }

  // Where the call is: ringing until India picks up, then connected.
  const callPhase: "calling" | "connected" | null =
    sessionKind !== "voice" || voiceMode !== "call" ? null : isConnected ? "connected" : isBusy ? "calling" : null;

  // What the mic button should show: the waveform from the click until the
  // voice conversation stops, the muted mic while muted, the plain mic else.
  const voiceConnected = sessionKind === "voice" && isConnected;
  const micState: "idle" | "live" | "muted" =
    voiceConnected && isMuted
      ? "muted"
      : voiceConnected || (sessionKind === "voice" && isBusy)
        ? "live"
        : "idle";

  return (
    <section
      aria-label="Assistant conversation"
      className="fixed z-30 flex flex-col overflow-hidden rounded-3xl bg-card shadow-[var(--shadow-float)] ring-1 ring-border max-md:inset-x-3 max-md:bottom-24 max-sm:top-[calc(4rem+1px+0.75rem)] max-md:sm:top-[calc(5rem+1px+0.75rem)] md:top-[calc(5rem+1px+1rem)] md:right-4 md:bottom-24 md:w-[29rem]"
    >
      <header className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span
            className={cn("size-2 rounded-full", statusColor)}
            aria-hidden="true"
          />
          <p>{statusLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          {status === "connecting" && (
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            aria-label={pinned ? "Unpin chat" : "Pin chat open"}
            aria-pressed={pinned}
            title={pinned ? "Unpin chat" : "Pin chat open"}
            onClick={onTogglePin}
            className={pinned ? "bg-foreground text-background hover:bg-foreground/85 hover:text-background" : undefined}
          >
            {pinned ? <PinOff /> : <Pin />}
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Minimize chat"
            title={pinned ? "Unpin the chat to minimize it" : "Minimize chat"}
            disabled={pinned}
            onClick={onMinimize}
          >
            <Minus />
          </Button>
        </div>
      </header>

      {problem && (
        <p
          role="alert"
          className="border-b border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive"
        >
          {problem}
        </p>
      )}

      {callPhase ? (
        <CallView
          key={callPhase}
          phase={callPhase}
          speaking={isSpeaking}
          muted={isMuted}
          captions={captions}
          onToggleMute={() => setMuted(!isMuted)}
          onEnd={handleEndCall}
        />
      ) : (
        <>
          <Messages
            messages={messages}
            thinking={thinking && isConnected}
            launching={launching && !problem}
            hint="Ask about guides and places in Milano, or call India to talk."
            onViewOnMap={onViewOnMap}
            onShowGuide={onShowGuide}
            preferences={preferences}
            onSuggest={handleSend}
          />

          {launching && !problem ? null : (
            <SuggestionChips
              suggestions={suggestionsFor({ hasSavedInterests })}
              disabled={isBusy}
              onPick={handleSend}
            />
          )}

          <Composer
            value={draft}
            disabled={isBusy}
            onChange={handleDraftChange}
            onSend={handleSend}
            onCall={handleCallPress}
            mic={{
              label: voiceConnected
                ? isMuted
                  ? "Unmute microphone"
                  : "Mute microphone"
                : isConnected
                  ? "Switch to voice"
                  : "Start voice conversation",
              state: micState,
              disabled: isBusy,
              onPress: handleMicPress,
            }}
          />
        </>
      )}
    </section>
  );
}
