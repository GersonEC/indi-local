"use client";

import { Loader2, Volume2 } from "lucide-react";
import { Streamdown } from "streamdown";
import type { ChatMessage } from "@/components/agent/chat-state";
import { CallSummary } from "@/components/agent/call-summary";
import { GuideList } from "@/components/agent/guide-list";
import { IndiMark } from "@/components/agent/indi-mark";
import { PlaceCard } from "@/components/agent/place-card";
import { toggleSpeech, useSpeechState } from "@/components/agent/speech";
import { cn } from "@/lib/utils";

/** Layout and styling follow the Vercel Chatbot template's message rendering. */

type MessageItemProps = {
  message: ChatMessage;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
};

export function MessageItem({ message, onViewOnMap, onShowGuide }: MessageItemProps) {
  if (message.role === "notice") {
    return (
      <div className="w-full text-center text-muted-foreground text-xs">
        {message.text}
        <span className="ml-2 text-[11px]">{formatTime(message.at)}</span>
      </div>
    );
  }

  const fromUser = message.role === "user";

  // A reply that began and then gave way to a tool call has nothing to show.
  const empty =
    !fromUser &&
    !message.streaming &&
    !message.text.trim() &&
    !message.places?.length &&
    !message.guides?.length &&
    !message.call;
  if (empty) return null;

  return (
    <div
      className={cn(
        "group/message w-full",
        !fromUser && "animate-[fade-up_0.25s_cubic-bezier(0.22,1,0.36,1)]",
      )}
      data-role={message.role}
    >
      {fromUser ? (
        <div className="flex flex-col items-end gap-2">
          <div className="w-fit max-w-[min(80%,56ch)] rounded-2xl rounded-br-lg border border-primary/20 bg-primary px-3.5 py-2 text-[13px] leading-[1.65] text-primary-foreground break-words whitespace-pre-wrap shadow-[var(--shadow-card)]">
            {message.text}
          </div>
          <time
            dateTime={new Date(message.at).toISOString()}
            className="px-1 text-[11px] text-muted-foreground"
          >
            {formatTime(message.at)}
          </time>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="flex h-[21px] shrink-0 items-center">
            <div className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground ring-1 ring-border/50">
              <IndiMark className="size-4" />
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {message.call ? (
              <CallSummary call={message.call} />
            ) : message.guides && message.guides.length > 0 ? (
              <GuideList guides={message.guides} onShowGuide={onShowGuide} />
            ) : message.places && message.places.length > 0 ? (
              <div className="flex min-w-0 flex-col gap-2">
                {message.places.map((place) => (
                  <PlaceCard key={place.id} place={place} onViewOnMap={onViewOnMap} />
                ))}
              </div>
            ) : message.streaming && !message.text ? (
              <span className="voice-shimmer text-[13px] leading-[1.65] font-medium">
                Thinking…
              </span>
            ) : (
              <div className="min-w-0 max-w-full overflow-hidden text-[13px] leading-[1.65] text-foreground">
                <Streamdown>{message.text}</Streamdown>
              </div>
            )}
            <div className="flex items-center gap-2">
              <time
                dateTime={new Date(message.at).toISOString()}
                className="text-[11px] text-muted-foreground"
              >
                {formatTime(message.at)}
              </time>
              {message.text.trim() && !message.streaming && !message.call && (
                <SpeakButton id={message.id} text={message.text} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Reads a written reply aloud; pressing it again stops it. */
function SpeakButton({ id, text }: { id: string; text: string }) {
  const state = useSpeechState(id);
  const label = state === "idle" ? "Read this reply aloud" : "Stop reading";
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={state !== "idle"}
      title={label}
      onClick={() => void toggleSpeech(id, text)}
      className={cn(
        "flex size-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        state === "playing" && "bg-muted text-foreground",
      )}
    >
      {state === "loading" ? <Loader2 className="size-3.5 animate-spin" /> : <Volume2 className="size-3.5" />}
    </button>
  );
}
