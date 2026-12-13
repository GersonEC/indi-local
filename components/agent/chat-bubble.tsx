"use client";

import { PhoneOff } from "lucide-react";
import { useConversationControls, useConversationStatus } from "@elevenlabs/react";
import { IndiMark } from "@/components/agent/indi-mark";
import { cn } from "@/lib/utils";

/**
 * The launcher docked in the bottom right corner while the chat panel is
 * minimized. The conversation keeps running underneath; the dot mirrors the
 * live session. A phone has no room for it next to the bars along the bottom.
 */
export function ChatBubble({ onOpen, inCall = false }: { onOpen: () => void; inCall?: boolean }) {
  const { status } = useConversationStatus();
  const { endSession } = useConversationControls();
  const live = status === "connected";
  const connecting = status === "connecting";

  // A call goes on while the chat is minimized, so the way back to it and the
  // way to end it stay on screen, on a phone too.
  if (inCall) {
    return (
      <div className="fixed right-4 bottom-4 z-30 flex items-center gap-2 rounded-full bg-card p-1.5 pl-4 shadow-[var(--shadow-float)] ring-1 ring-border">
        <button
          type="button"
          onClick={onOpen}
          aria-label="Back to the call"
          className="flex cursor-pointer items-center gap-2 text-sm font-medium"
        >
          <span aria-hidden="true" className={cn("size-2.5 rounded-full", live ? "animate-pulse bg-emerald-500" : "bg-amber-500")} />
          {live ? "In call with India" : "Calling India…"}
        </button>
        <button
          type="button"
          onClick={() => endSession()}
          aria-label="End call"
          title="End call"
          className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-destructive text-white transition-transform duration-150 hover:scale-105 active:scale-95 motion-reduce:transition-none"
        >
          <PhoneOff className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open chat"
      title="Open chat"
      className="fixed right-4 bottom-4 z-30 flex size-14 items-center justify-center rounded-full bg-card shadow-[var(--shadow-float)] ring-1 ring-border transition-transform duration-150 hover:scale-105 active:scale-95 motion-reduce:transition-none max-md:hidden"
    >
      <IndiMark className="size-8" />
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 right-0.5 size-3 rounded-full ring-2 ring-background",
          live ? "bg-emerald-500" : connecting ? "bg-amber-500" : "hidden",
        )}
      />
    </button>
  );
}
