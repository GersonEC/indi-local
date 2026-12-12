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
import { searchProfiles } from "@/lib/profiles";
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

export function AgentChat() {
  const [messages, dispatch] = useReducer(chatReducer, EMPTY_MESSAGES);
  const [thinking, setThinking] = useState(false);
  /** False while the panel is minimized to the floating chat bubble. */
  const [open, setOpen] = useState(true);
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
   * The agent's `search_profiles` client tool (generative UI): the agent
   * calls it with a role to look for, we render profile cards into the
   * transcript and return a summary for the agent to speak.
   */
  const searchProfilesTool = useCallback(
    async (parameters: { role?: string }) => {
      const matches = searchProfiles(parameters?.role);
      if (matches.length === 0) {
        return JSON.stringify({ count: 0, names: [] });
      }
      dispatch({
        type: "show-cards",
        id: `cards-${Date.now()}`,
        cards: matches,
        at: Date.now(),
      });
      return JSON.stringify({
        count: matches.length,
        names: matches.map((profile) => profile.name),
        roles: matches.map((profile) => profile.role),
      });
    },
    [],
  );

  return (
    <ConversationProvider
      clientTools={{ search_profiles: searchProfilesTool }}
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
      {!open && <ChatBubble onOpen={() => setOpen(true)} />}
    </ConversationProvider>
  );
}

type AgentChatPanelProps = {
  messages: ChatMessage[];
  thinking: boolean;
  /** Hides the panel and shows the floating chat bubble. */
  onMinimize: () => void;
  onUserMessage: (text: string) => void;
};

function AgentChatPanel({
  messages,
  thinking,
  onMinimize,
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

  const statusLabel =
    status === "error"
      ? "Connection failed"
      : !isConnected
        ? isBusy
          ? "Connecting"
          : "Not connected"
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
      className="flex h-[calc(100dvh-10rem)] min-h-[28rem] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm"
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
        hint="Message the assistant, or use the microphone to talk."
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
