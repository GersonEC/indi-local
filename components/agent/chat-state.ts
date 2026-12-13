/**
 * The chat transcript state: message shape and the reducer that folds
 * ElevenLabs session events into a message list. Pure TypeScript, no React,
 * so it can be tested outside a component tree.
 */

import type { GuideHit, PlaceHit } from "@/components/milano/search";

/** One thing said during a call. */
export type CallTurn = { role: "user" | "agent"; text: string; at: number };

/** A finished voice call, written into the chat as a passage. */
export type CallRecord = {
  startedAt: number;
  endedAt: number;
  turns: CallTurn[];
  /** What came of the call on the map: places looked at, itineraries made or changed. */
  findings: string[];
  /** Who ended it. */
  endedBy: "user" | "agent" | "dropped";
  /** ElevenLabs' summary of the call, once it is written. */
  summary: string | null;
  /** The summary is still being written. */
  summaryPending: boolean;
};

export type ChatMessage = {
  id: string;
  role: "user" | "agent" | "notice";
  text: string;
  /** The agent's reply is still arriving. */
  streaming: boolean;
  /** When the message appeared, as epoch milliseconds. */
  at: number;
  /** Generative UI: place cards rendered from a client tool call. */
  places?: PlaceHit[];
  /** Generative UI: guide cards rendered from a client tool call. */
  guides?: GuideHit[];
  /** A voice call that has ended: its findings and transcript. */
  call?: CallRecord;
};

export type ChatAction =
  | { type: "clear" }
  | { type: "message"; id: string; role: "user" | "notice"; text: string; at: number }
  | { type: "reply-start"; id: string; at: number }
  | { type: "reply-delta"; id: string; text: string; at: number }
  | { type: "reply-end"; id: string }
  | { type: "reply-final"; id?: string; fallbackId: string; text: string; at: number }
  | { type: "reply-correction"; original: string; corrected: string }
  | { type: "show-places"; id: string; places: PlaceHit[]; at: number }
  | { type: "show-guides"; id: string; guides: GuideHit[]; at: number }
  | { type: "call"; id: string; call: CallRecord; at: number }
  | { type: "call-summary"; id: string; summary: string | null };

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
    case "show-places": {
      // Generative UI from a client tool call: cards land as their own row.
      return [
        ...finishOpenReplies(messages),
        {
          id: action.id,
          role: "agent",
          text: "",
          streaming: false,
          at: action.at,
          places: action.places,
        },
      ];
    }
    case "show-guides": {
      return [
        ...finishOpenReplies(messages),
        {
          id: action.id,
          role: "agent",
          text: "",
          streaming: false,
          at: action.at,
          guides: action.guides,
        },
      ];
    }
    case "call":
      return [
        ...finishOpenReplies(messages),
        { id: action.id, role: "agent", text: "", streaming: false, at: action.at, call: action.call },
      ];
    case "call-summary":
      return messages.map((message) =>
        message.id === action.id && message.call
          ? { ...message, call: { ...message.call, summary: action.summary, summaryPending: false } }
          : message,
      );
    case "reply-correction": {
      const index = findCorrectedReply(messages, action.original);
      if (index === -1) return messages;
      return action.corrected
        ? patchReply(messages, index, { text: action.corrected, streaming: false })
        : withoutIndex(messages, index);
    }
  }
}
