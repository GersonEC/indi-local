"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  ConversationProvider,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from "@elevenlabs/react";
import { Minus } from "lucide-react";
import { ChatBubble } from "@/components/agent/chat-bubble";
import { Composer } from "@/components/agent/composer";
import {
  type ChatMessage,
  chatReducer,
} from "@/components/agent/chat-state";
import { Messages } from "@/components/agent/messages";
import { Button } from "@/components/ui/button";
import { buildPlan } from "@/components/milano/plan";
import type { TripPreferences } from "@/components/milano/preferences";
import { searchGuides, searchPlaces } from "@/components/milano/search";
import { loadTripPreferences } from "@/lib/profile";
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
  /** Lifts the bubble clear of a bar along the bottom of the page. */
  raised?: boolean;
};

/**
 * The assistant on the Milano pages: a bubble docked in the bottom right
 * corner that opens the conversation over the right side. Cards in the chat
 * can minimize it again and point at the map.
 */
export function AgentChat({ onViewOnMap, onShowGuide, raised = false }: AgentChatProps) {
  const [messages, dispatch] = useReducer(chatReducer, EMPTY_MESSAGES);
  const [thinking, setThinking] = useState(false);
  /** False while the panel is minimized to the chat bubble, which is how it starts. */
  const [open, setOpen] = useState(false);
  const thinkingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typed = useRef({ text: "", sentAt: 0 });
  const typedCount = useRef(0);
  /** The reply whose parts are arriving, for parts that carry no id. */
  const openReply = useRef<string | null>(null);

  useEffect(
    () => () => clearTimeout(thinkingTimer.current ?? undefined),
    [],
  );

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
    [],
  );

  /**
   * The agent's `search_guides` client tool: the guides, who are the locals
   * behind the profile pages. Same shape as `search_places`.
   */
  const searchGuidesTool = useCallback(
    async (parameters: { query?: string; limit?: number }) => {
      const guides = searchGuides({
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
    [],
  );

  /**
   * What the visitor saved in onboarding that helps plan: interests, days,
   * pace. Read here, on the visitor's own device, and never sent to the
   * agent; the tool result only says which interests the plan used.
   */
  const savedPreferences = useRef<Promise<TripPreferences | null> | null>(null);
  const getSavedPreferences = useCallback(() => {
    savedPreferences.current ??= loadTripPreferences().catch(() => null);
    return savedPreferences.current;
  }, []);

  /**
   * The agent's `create_itinerary` client tool: builds a day-by-day plan from
   * the places on the map. What the visitor asked for wins; what they did not
   * say comes from their saved interests.
   */
  const createItineraryTool = useCallback(
    async (parameters: { interests?: string; days?: number; pace?: string; local?: string }) => {
      const saved = await getSavedPreferences();
      const plan = buildPlan(
        {
          interests: parameters?.interests,
          days: typeof parameters?.days === "number" ? parameters.days : undefined,
          pace: parameters?.pace,
          local: parameters?.local,
        },
        saved,
      );
      if (plan.stops.length === 0) {
        return JSON.stringify({
          count: 0,
          note: "No itinerary could be built from the places on the map. Say so and ask what the visitor likes.",
        });
      }
      dispatch({ type: "show-plan", id: `plan-${Date.now()}`, plan, at: Date.now() });
      const asked = typeof parameters?.days === "number" ? Math.min(Math.max(Math.round(parameters.days), 1), 4) : null;
      return JSON.stringify({
        days: plan.days.length,
        stops: plan.stops.length,
        basedOn: plan.basedOn,
        basedOnSavedInterests: plan.fromProfile,
        matchedWhatWasAsked: plan.matched,
        note:
          "The itinerary is on the visitor's screen as a card with an Add to my itinerary button; it is not saved until they press it. Do not read every stop out; say what the plan is built around and what the day looks like, and invite changes." +
          (plan.matched ? "" : " Nothing on the map matched exactly, so say these are highlights and ask what they would like instead.") +
          (asked !== null && plan.days.length < asked
            ? ` The map only had enough matching places for ${plan.days.length} day${plan.days.length === 1 ? "" : "s"}; say so.`
            : ""),
        plan: plan.days.map((day) => ({
          day: day.day,
          stops: day.stops.map(({ place, slot }) => ({
            name: place.name,
            time: slot,
            recommendedBy: place.localName,
            tagline: place.tagline,
            bestTime: place.when,
            localTip: place.note,
          })),
        })),
      });
    },
    [getSavedPreferences],
  );

  function viewOnMap(placeId: string) {
    setOpen(false);
    onViewOnMap(placeId);
  }

  function showGuide(guideId: string) {
    setOpen(false);
    onShowGuide(guideId);
  }

  return (
    <ConversationProvider
      clientTools={{
        search_places: searchPlacesTool,
        search_guides: searchGuidesTool,
        create_itinerary: createItineraryTool,
      }}
      onMessage={({ message, role, event_id, response_id }) => {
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
          onMinimize={() => setOpen(false)}
          onViewOnMap={viewOnMap}
          onShowGuide={showGuide}
          onViewItinerary={() => setOpen(false)}
          preferences={getSavedPreferences}
          onUserMessage={(text) => {
            typed.current = { text, sentAt: Date.now() };
            typedCount.current += 1;
            dispatch({
              type: "message",
              id: `typed-${typedCount.current}`,
              role: "user",
              text,
              at: Date.now(),
            });
            showThinking();
          }}
        />
      </div>
      {!open && <ChatBubble raised={raised} onOpen={() => setOpen(true)} />}
    </ConversationProvider>
  );
}

type AgentChatPanelProps = {
  messages: ChatMessage[];
  thinking: boolean;
  /** Hides the panel and shows the floating chat bubble. */
  onMinimize: () => void;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
  /** The visitor is going to the itinerary page. */
  onViewItinerary: () => void;
  /** Their saved planning details, to suggest an itinerary from them. */
  preferences: () => Promise<TripPreferences | null>;
  onUserMessage: (text: string) => void;
};

function AgentChatPanel({
  messages,
  thinking,
  onMinimize,
  onViewOnMap,
  onShowGuide,
  onViewItinerary,
  preferences,
  onUserMessage,
}: AgentChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** What the live conversation is: chat, voice, or none yet. */
  const [sessionKind, setSessionKind] = useState<AgentSessionMode | null>(null);
  /** A typed message waiting for its chat connection to finish. */
  const pending = useRef<string | null>(null);

  const { status, message: statusMessage } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const { isMuted, setMuted } = useConversationInput();
  const { startSession, endSession, sendUserMessage, sendUserActivity } =
    useConversationControls();

  const isConnected = status === "connected";
  const isBusy = starting || status === "connecting";
  const problem = error ?? (status === "error" ? statusMessage : null);

  // The conversation only starts with the first message or the microphone, so
  // before that the panel is ready rather than disconnected.
  const statusLabel =
    status === "error"
      ? "Connection failed"
      : !isConnected
        ? isBusy
          ? "Connecting"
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
    onUserMessage(text);
    sendUserMessage(text);
  }, [status, onUserMessage, sendUserMessage]);

  // A message that never made it onto a connection goes back in the draft.
  useEffect(() => {
    if ((status === "error" || status === "disconnected") && pending.current) {
      setDraft(pending.current);
      pending.current = null;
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
        setDraft(pending.current);
        pending.current = null;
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
      throw new Error("Voice mode needs a secure page: use https or localhost.");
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

  async function startVoiceSession() {
    setError(null);
    setStarting(true);
    try {
      setSessionKind("voice");
      await requestMicrophone();
      const session = await fetchSession("voice");
      startSession({ conversationToken: session.conversationToken });
    } catch (caught) {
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
  async function switchToVoice() {
    setError(null);
    setStarting(true);
    try {
      // Ask for the microphone first, so a decline leaves the chat untouched.
      await requestMicrophone();
      setSessionKind("voice");
      endSession();
      const session = await fetchSession("voice");
      startSession({ conversationToken: session.conversationToken });    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Voice could not be started.",
      );
    } finally {
      setStarting(false);
    }
  }

  function handleMicPress() {
    if (isBusy) return;
    if (isConnected && sessionKind === "voice") {
      setMuted(!isMuted);
    } else if (isConnected) {
      void switchToVoice();
    } else {
      void startVoiceSession();
    }
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    // Typing counts as activity, so a voice agent waits instead of butting in.
    if (isConnected && sessionKind === "voice") sendUserActivity();
  }

  function handleSend(text: string) {
    if (isBusy) return;
    if (isConnected) {
      onUserMessage(text);
      sendUserMessage(text);
      setDraft("");
      return;
    }
    // Chat is the default: the first message connects, then goes out.
    pending.current = text;
    setDraft("");
    void startChatSession();
  }

  function handleCancel() {
    if (pending.current) {
      setDraft(pending.current);
      pending.current = null;
    }
    endSession();
  }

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
          <span className={cn("size-2 rounded-full", statusColor)} aria-hidden="true" />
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
            aria-label="Minimize chat"
            title="Minimize chat"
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

      <Messages
        messages={messages}
        thinking={thinking && isConnected}
        hint="Ask about guides and places in Milano, or use the microphone to talk."
        onViewOnMap={onViewOnMap}
        onShowGuide={onShowGuide}
        onViewItinerary={onViewItinerary}
        preferences={preferences}
        onSuggest={handleSend}
      />

      <Composer
        value={draft}
        disabled={isBusy}
        onChange={handleDraftChange}
        onSend={handleSend}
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
    </section>
  );
}
