"use client";

import {
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { ArrowUp, Mic, MicOff, Phone } from "lucide-react";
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
  /** Starts a voice call. The button for it takes the place of Send while nothing is typed. */
  onCall?: () => void;
  mic?: ComposerMic;
};

export function Composer({
  value,
  disabled,
  onChange,
  onSend,
  onCall,
  mic,
}: ComposerProps) {
  const text = value.trim();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Grow the textarea with its content, like the template's prompt input.
  // The panel stays mounted while minimized and has no layout then, so a
  // measure of 0 means "not visible yet": keep the natural one-row height
  // rather than pinning the textarea at 0px.
  const resize = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const height = textarea.scrollHeight;
    if (height > 0) textarea.style.height = `${Math.min(height, 192)}px`;
  }, []);

  useEffect(() => {
    resize();
  }, [value, resize]);

  // Measure again when the panel is shown after being minimized, or resized.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const observer = new ResizeObserver(resize);
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [resize]);

  function focusTextarea(event: MouseEvent<HTMLDivElement>) {
    // Buttons and the textarea itself handle their own clicks.
    if ((event.target as HTMLElement).closest("button, textarea")) return;
    event.preventDefault();
    textareaRef.current?.focus();
  }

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
      <div
        // A click on the card's padding should put the cursor in the box.
        onMouseDown={focusTextarea}
        className="cursor-text rounded-2xl border border-border/60 bg-card shadow-[var(--shadow-composer)] transition-shadow focus-within:shadow-[var(--shadow-composer-focus)]"
      >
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
        <div className="flex items-center justify-end gap-2 px-2.5 pb-2.5 pt-1">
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
          {mic?.state === "live" ? null : text || !onCall ? (
            <Button
              type="submit"
              size="icon"
              className="size-9 shrink-0 rounded-full"
              disabled={disabled || !text}
              aria-label="Send message"
            >
              <ArrowUp />
            </Button>
          ) : (
            // Nothing typed: the same place offers a call instead.
            <Button
              type="button"
              size="icon"
              className="size-9 shrink-0 rounded-full"
              disabled={disabled}
              aria-label="Call India"
              title="Call India"
              onClick={onCall}
            >
              <Phone />
            </Button>
          )}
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
