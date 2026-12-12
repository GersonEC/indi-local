"use client";

import { MessageSquare } from "lucide-react";
import { useConversationStatus } from "@elevenlabs/react";
import { cn } from "@/lib/utils";

/**
 * The floating launcher shown while the chat panel is minimized. The
 * conversation keeps running underneath; the dot mirrors the live session.
 */
export function ChatBubble({ onOpen }: { onOpen: () => void }) {
  const { status } = useConversationStatus();
  const live = status === "connected";
  const connecting = status === "connecting";

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open chat"
      title="Open chat"
      className="fixed right-6 bottom-6 z-50 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[var(--shadow-float)] transition-transform hover:scale-105 active:scale-95"
    >
      <MessageSquare className="size-6" />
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
