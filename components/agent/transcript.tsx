"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type ChatMessage = {
  id: string;
  role: "user" | "agent" | "notice";
  text: string;
  /** The agent's reply is still arriving. */
  streaming: boolean;
  /** When the message appeared, as epoch milliseconds. */
  at: number;
};

export type ChatAction =
  | { type: "clear" }
  | { type: "message"; id: string; role: "user" | "notice"; text: string; at: number }
  | { type: "reply-start"; id: string; at: number }
  | { type: "reply-delta"; id: string; text: string; at: number }
  | { type: "reply-end"; id: string }
  | { type: "reply-final"; id?: string; fallbackId: string; text: string; at: number }
  | { type: "reply-correction"; original: string; corrected: string };

type ReplyPatch = Partial<Pick<ChatMessage, "text" | "streaming">>;

function findReply(messages: ChatMessage[], id: string): number {
  return messages.findIndex(
    (message) => message.role === "agent" && message.id === id,
  );
}

/** Index of the agent's newest reply, or of the newest one still streaming. */
function findLatestReply(
  messages: ChatMessage[],
  streamingOnly: boolean,
): number {
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index];
    if (message.role === "agent" && (!streamingOnly || message.streaming)) {
      return index;
    }
  }
  return -1;
}

/** The reply an interruption shortened: the one it quotes, or the newest. */
function findCorrectedReply(messages: ChatMessage[], original: string): number {
  let newest = -1;
  for (let index = messages.length - 1; index >= 0; index--) {
    if (messages[index].role !== "agent") continue;
    if (messages[index].text === original) return index;
    if (newest === -1) newest = index;
  }
  return newest;
}

function patchReply(
  messages: ChatMessage[],
  index: number,
  patch: ReplyPatch,
): ChatMessage[] {
  return messages.map((message, i) =>
    i === index ? { ...message, ...patch } : message,
  );
}

/** Marks every reply as finished: a new turn means the last one is over. */
function finishOpenReplies(messages: ChatMessage[]): ChatMessage[] {
  if (!messages.some((message) => message.streaming)) return messages;
  return messages.map((message) =>
    message.streaming ? { ...message, streaming: false } : message,
  );
}

function withoutIndex(messages: ChatMessage[], index: number) {
  return messages.filter((_, i) => i !== index);
}

export function chatReducer(
  messages: ChatMessage[],
  action: ChatAction,
): ChatMessage[] {
  switch (action.type) {
    case "clear":
      return [];
    case "message":
      return [
        ...finishOpenReplies(messages),
        {
          id: action.id,
          role: action.role,
          text: action.text,
          streaming: false,
          at: action.at,
        },
      ];
    case "reply-start": {
      const settled = finishOpenReplies(messages);
      // A repeated start means the server is resending a reply it began.
      const index = findReply(settled, action.id);
      return index === -1
        ? [
            ...settled,
            { id: action.id, role: "agent", text: "", streaming: true, at: action.at },
          ]
        : patchReply(settled, index, { streaming: true });
    }
    case "reply-delta": {
      let next = messages;
      let index = findReply(next, action.id);
      if (index === -1) {
        // The start event was missed, so this delta opens the reply.
        next = finishOpenReplies(next);
        next = [
          ...next,
          { id: action.id, role: "agent", text: "", streaming: true, at: action.at },
        ];
        index = next.length - 1;
      }
      return patchReply(next, index, { text: next[index].text + action.text });
    }
    case "reply-end": {
      const index = findReply(messages, action.id);
      return index === -1
        ? messages
        : patchReply(messages, index, { streaming: false });
    }
    case "reply-final": {
      // The final text commits the reply it belongs to. With no matching id,
      // that is the reply still streaming.
      const byId = action.id ? findReply(messages, action.id) : -1;
      const index = byId !== -1 ? byId : findLatestReply(messages, true);
      // Empty final text takes back a reply the server chose not to keep.
      if (!action.text) {
        return index === -1 ? messages : withoutIndex(messages, index);
      }
      return index === -1
        ? [
            ...messages,
            {
              id: action.fallbackId,
              role: "agent",
              text: action.text,
              streaming: false,
              at: action.at,
            },
          ]
        : patchReply(messages, index, { text: action.text, streaming: false });
    }
    case "reply-correction": {
      const index = findCorrectedReply(messages, action.original);
      if (index === -1) return messages;
      return action.corrected
        ? patchReply(messages, index, { text: action.corrected, streaming: false })
        : withoutIndex(messages, index);
    }
  }
}

export function Transcript({
  messages,
  thinking,
  hint,
}: {
  messages: ChatMessage[];
  thinking: boolean;
  hint: string;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);

  // Keep the newest line in view as the conversation grows.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, [messages, thinking]);

  return (
    <div
      ref={viewportRef}
      role="log"
      aria-label="Conversation"
      className="min-h-0 flex-1 overflow-y-auto"
    >
      {messages.length === 0 && !thinking ? (
        <p className="px-6 py-16 text-center text-sm text-muted-foreground">
          {hint}
        </p>
      ) : (
        <ol className="flex flex-col gap-3 px-4 py-4">
          {messages.map((message) => (
            <TranscriptLine key={message.id} message={message} />
          ))}
          {thinking && (
            <li className="text-sm text-muted-foreground">Thinking…</li>
          )}
        </ol>
      )}
    </div>
  );
}

function TranscriptLine({ message }: { message: ChatMessage }) {
  if (message.role === "notice") {
    return (
      <li className="text-center text-xs text-muted-foreground">
        {message.text}
        <span className="ml-2 text-[11px]">{formatTime(message.at)}</span>
      </li>
    );
  }

  const fromUser = message.role === "user";
  return (
    <li
      className={cn("flex flex-col", fromUser ? "items-end" : "items-start")}
    >
      <p
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words",
          fromUser
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : "rounded-bl-sm bg-muted text-foreground",
        )}
      >
        {message.streaming ? (
          <>
            {/* Screen readers hear the reply once, when it is complete. */}
            <span aria-hidden="true">{message.text}</span>
            <span className="sr-only">The assistant is replying</span>
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-current align-middle motion-reduce:animate-none"
            />
          </>
        ) : (
          message.text
        )}
      </p>
      <time
        dateTime={new Date(message.at).toISOString()}
        className="mt-0.5 px-1 text-[11px] text-muted-foreground"
      >
        {formatTime(message.at)}
      </time>
    </li>
  );
}

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
