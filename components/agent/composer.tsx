"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
} from "react";
import { ArrowUp, Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Grow the textarea with its content, like the template's prompt input.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 192)}px`;
  }, [value]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !text) return;
    onSend(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
      return;
    event.preventDefault();
    if (disabled || !text) return;
    onSend(text);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-4xl px-2 pb-4 md:px-4"
    >
      <div className="rounded-2xl border border-border/60 bg-card shadow-[var(--shadow-composer)] transition-shadow focus-within:shadow-[var(--shadow-composer-focus)]">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? "Connecting…" : "Type a message…"}
          aria-label="Message"
          autoComplete="off"
          className="max-h-48 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-sm leading-[1.65] outline-none placeholder:text-muted-foreground"
        />
        <div className="flex items-center justify-between px-2.5 pb-2.5 pt-1">
          {mic && (
            <Button
              variant={mic.state === "live" ? "default" : "outline"}
              className="size-9 shrink-0 rounded-full"
              aria-label={mic.label}
              aria-pressed={mic.state === "muted"}
              title={mic.label}
              disabled={mic.disabled}
              onClick={mic.onPress}
              type="button"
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
          <Button
            type="submit"
            size="icon"
            className={cn(
              "size-9 shrink-0 rounded-full",
              !mic && "ml-auto",
            )}
            disabled={disabled || !text}
            aria-label="Send message"
          >
            <ArrowUp />
          </Button>
        </div>
      </div>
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
