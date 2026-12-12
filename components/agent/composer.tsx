"use client";

import type { FormEvent } from "react";
import { Mic, MicOff, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ComposerMic = {
  /** Tooltip and accessible name. */
  label: string;
  /** idle shows the mic; live shows the waveform; muted shows the muted mic. */
  state: "idle" | "live" | "muted";
  disabled: boolean;
  onPress: () => void;
};

type ComposerProps = {
  value: string;
  /** True while a connection is being established, when sending is impossible. */
  disabled: boolean;
  onChange: (value: string) => void;
  onSend: (text: string) => void;
  mic?: ComposerMic;
};

export function Composer({
  value,
  disabled,
  onChange,
  onSend,
  mic,
}: ComposerProps) {
  const text = value.trim();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !text) return;
    onSend(text);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 border-t border-border p-3"
    >
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={disabled ? "Connecting…" : "Type a message"}
        aria-label="Message"
        autoComplete="off"
        className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      {mic && (
        <Button
          type="button"
          variant={mic.state === "live" ? "default" : "outline"}
          className="size-10 shrink-0 rounded-full"
          aria-label={mic.label}
          aria-pressed={mic.state === "muted"}
          title={mic.label}
          disabled={mic.disabled}
          onClick={mic.onPress}
        >
          {mic.state === "live" ? (
            <Waveform />
          ) : mic.state === "muted" ? (
            <MicOff />
          ) : (
            <Mic />
          )}
        </Button>
      )}
      <Button type="submit" size="lg" disabled={disabled || !text}>
        <Send data-icon="inline-start" />
        Send
      </Button>
    </form>
  );
}

/** Five bouncing bars: the voice conversation is live. */
function Waveform() {
  return (
    <span aria-hidden="true" className="flex h-4 items-center gap-[3px]">
      {[0, 1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className="voice-eq-bar h-4 w-[3px] rounded-full bg-current"
          style={{ animationDelay: `${bar * 140}ms` }}
        />
      ))}
    </span>
  );
}
