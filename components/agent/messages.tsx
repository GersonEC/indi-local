"use client";

import { ArrowDown, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/components/agent/chat-state";
import { Greeting } from "@/components/agent/greeting";
import { ItinerarySuggestion } from "@/components/agent/itinerary-suggestion";
import { MessageItem } from "@/components/agent/message-item";
import type { TripPreferences } from "@/components/milano/preferences";
import { cn } from "@/lib/utils";

/** Scroll container, greeting and follow-pill, in the template's layout. */

type MessagesProps = {
  messages: ChatMessage[];
  thinking: boolean;
  /** An itinerary is being made for a visitor who asked for it up front: no welcome, just progress. */
  launching: boolean;
  hint: string;
  onViewOnMap: (placeId: string) => void;
  onShowGuide: (guideId: string) => void;
  onViewItinerary: () => void;
  preferences: () => Promise<TripPreferences | null>;
  /** Sends a message to the agent as the visitor. */
  onSuggest: (text: string) => void;
};

export function Messages({ messages, thinking, launching, hint, onViewOnMap, onShowGuide, onViewItinerary, preferences, onSuggest }: MessagesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const checkIfAtBottom = useCallback(() => {
    const container = containerRef.current;
    if (!container) return true;
    const { scrollTop, scrollHeight, clientHeight } = container;
    return scrollTop + clientHeight >= scrollHeight - 100;
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ behavior, top: container.scrollHeight });
  }, []);

  // Follow the conversation while the reader is at the bottom; if they
  // scrolled up to read, leave them there and show the follow pill.
  useEffect(() => {
    if (isAtBottomRef.current) scrollToBottom("auto");
  }, [messages, thinking, scrollToBottom]);

  const handleScroll = useCallback(() => {
    const atBottom = checkIfAtBottom();
    isAtBottomRef.current = atBottom;
    setIsAtBottom(atBottom);
  }, [checkIfAtBottom]);

  return (
    <div className="relative min-h-0 flex-1 bg-background">
      {messages.length === 0 && !thinking && !launching && (
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 px-3">
          <Greeting hint={hint} />
          <ItinerarySuggestion preferences={preferences} onSuggest={onSuggest} />
        </div>
      )}
      <div
        ref={containerRef}
        className="absolute inset-0 touch-pan-y overflow-y-auto"
        onScroll={handleScroll}
      >
        <div className="mx-auto flex min-h-full max-w-4xl flex-col gap-5 px-2 py-6 md:gap-7 md:px-4">
          {messages.map((message) => (
            <MessageItem key={message.id} message={message} onViewOnMap={onViewOnMap} onShowGuide={onShowGuide} onViewItinerary={onViewItinerary} />
          ))}
          {(thinking || launching) && (
            <div className="flex items-start gap-3">
              <div className="flex h-[21px] shrink-0 items-center">
                <div className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground ring-1 ring-border/50">
                  <Sparkles className="size-[13px]" />
                </div>
              </div>
              <span className="voice-shimmer text-[13px] leading-[1.65] font-medium">
                {launching ? "Choosing places based on your interests…" : "Thinking…"}
              </span>
            </div>
          )}
          <div className="min-h-6 min-w-6 shrink-0" />
        </div>
      </div>
      <button
        aria-label="Scroll to bottom"
        type="button"
        onClick={() => scrollToBottom("smooth")}
        className={cn(
          "absolute bottom-4 left-1/2 z-10 flex h-7 -translate-x-1/2 items-center rounded-full border border-border/50 bg-card/90 px-3.5 text-[10px] shadow-[var(--shadow-float)] backdrop-blur-lg transition-all duration-200",
          isAtBottom
            ? "pointer-events-none scale-90 opacity-0"
            : "pointer-events-auto scale-100 opacity-100",
        )}
      >
        <ArrowDown className="size-3 text-muted-foreground" />
      </button>
    </div>
  );
}
