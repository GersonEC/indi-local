"use client";

import { useEffect, useState } from "react";
import { Mic, MicOff, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/components/agent/call-summary";
import { cn } from "@/lib/utils";
import { IndiMark } from "@/components/agent/indi-mark";

type CallViewProps = {
  /** Ringing until India picks up, then connected. */
  phase: "calling" | "connected";
  /** India is talking right now. */
  speaking: boolean;
  muted: boolean;
  /** The latest thing each side said, as it was heard. */
  captions: { user: string; agent: string };
  onToggleMute: () => void;
  onEnd: () => void;
};

/**
 * The chat panel while a voice call is going: it says who the visitor is
 * calling and whether India has picked up, shows what is being said, and
 * holds the controls to mute and to hang up.
 */
export function CallView({ phase, speaking, muted, captions, onToggleMute, onEnd }: CallViewProps) {
  const connected = phase === "connected";
  // Mounted again when India picks up (the parent keys it by phase), so this counts from then.
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [connected]);
  const seconds = (now - startedAt) / 1000;
  const status = !connected ? "Calling India…" : "India is connected";
  const detail = !connected
    ? "Allow the microphone if your browser asks."
    : muted
      ? "Your microphone is muted"
      : speaking
        ? "India is speaking"
        : "Listening";

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-between gap-4 overflow-y-auto px-6 py-6 text-center">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="relative flex size-28 items-center justify-center">
          {/* Rings while ringing, a calmer pulse while India talks. */}
          {(!connected || speaking) && (
            <>
              <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-primary/20 motion-reduce:animate-none" />
              <span
                aria-hidden="true"
                className="absolute inset-3 animate-ping rounded-full bg-primary/20 [animation-delay:300ms] motion-reduce:animate-none"
              />
            </>
          )}
          <span
            className={cn(
              "relative flex size-20 items-center justify-center rounded-full bg-card shadow-[var(--shadow-float)] ring-1 ring-border transition-opacity",
              !connected && "opacity-60",
            )}
          >
            <IndiMark className="size-10" />
          </span>
        </div>

        <div role="status" aria-live="polite">
          <h2 className="text-lg font-semibold">{status}</h2>
          <p className="mt-0.5 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            {connected && <span className="tabular-nums">{formatDuration(seconds)}</span>}
            {connected && <span aria-hidden="true">·</span>}
            <span>{detail}</span>
          </p>
        </div>

        {connected && (captions.agent || captions.user) && (
          <div className="w-full max-w-sm space-y-2 text-sm">
            {captions.user && (
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">You</span> {captions.user}
              </p>
            )}
            {captions.agent && (
              <p>
                <span className="font-medium">India</span> {captions.agent}
              </p>
            )}
          </div>
        )}

        {connected && !captions.agent && !captions.user && (
          <p className="max-w-xs text-sm text-muted-foreground">
            Speak in any language and India answers in yours. Ask for places, or to change your itinerary.
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-14 rounded-full"
          aria-label={muted ? "Unmute microphone" : "Mute microphone"}
          aria-pressed={muted}
          title={muted ? "Unmute microphone" : "Mute microphone"}
          disabled={!connected}
          onClick={onToggleMute}
        >
          {muted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="icon"
          className="size-14 rounded-full"
          aria-label={connected ? "End call" : "Cancel call"}
          title={connected ? "End call" : "Cancel call"}
          onClick={onEnd}
        >
          <PhoneOff className="size-5" />
        </Button>
      </div>
    </div>
  );
}
