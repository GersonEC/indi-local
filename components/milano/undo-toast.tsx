"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type UndoOffer = { id: number; message: string; undo: () => void };

/** One undo at a time: a new offer replaces the one on screen. */
export function useUndo() {
  const [offer, setOffer] = useState<UndoOffer | null>(null);
  const offerUndo = useCallback((message: string, undo: () => void) => setOffer({ id: Date.now(), message, undo }), []);
  const dismiss = useCallback(() => setOffer(null), []);
  return { offer, offerUndo, dismiss };
}

/** Long enough to read the message and decide. */
const DURATION = 6000;

type Reason = "hover" | "press" | "focus" | "hidden" | "blur";

/** The live region stays mounted so screen readers hear each new offer. */
export function UndoToast({ offer, onDismiss, className }: { offer: UndoOffer | null; onDismiss: () => void; className?: string }) {
  return (
    <div aria-live="polite" className={cn("pointer-events-none flex justify-center", className)}>
      {offer ? <Toast key={offer.id} offer={offer} onDismiss={onDismiss} /> : null}
    </div>
  );
}

function Toast({ offer, onDismiss }: { offer: UndoOffer; onDismiss: () => void }) {
  const dismissRef = useRef(onDismiss);
  const reasons = useRef(new Set<Reason>());
  const left = useRef(DURATION);
  const startedAt = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    dismissRef.current = onDismiss;
  });

  // The timer waits while the visitor is reading or can't see it, and picks up from what was left.
  const pause = useCallback((reason: Reason) => {
    if (reasons.current.size === 0 && timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
      left.current -= performance.now() - startedAt.current;
    }
    reasons.current.add(reason);
  }, []);

  const run = useCallback(() => {
    startedAt.current = performance.now();
    timer.current = window.setTimeout(() => dismissRef.current(), Math.max(0, left.current));
  }, []);

  const resume = useCallback(
    (reason: Reason) => {
      if (reasons.current.delete(reason) && reasons.current.size === 0) run();
    },
    [run],
  );

  useEffect(() => {
    const held = reasons.current;
    run();
    if (document.hidden) pause("hidden");
    const onVisibility = () => (document.hidden ? pause("hidden") : resume("hidden"));
    const onBlur = () => pause("blur");
    const onFocus = () => resume("blur");
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      held.clear();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [run, pause, resume]);

  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") pause("hover");
      }}
      onPointerLeave={() => resume("hover")}
      onPointerDown={() => pause("press")}
      onPointerUp={() => resume("press")}
      onPointerCancel={() => resume("press")}
      onFocus={() => pause("focus")}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resume("focus");
      }}
      className="mil-float mil-toast pointer-events-auto flex max-w-full items-center gap-3 rounded-full bg-foreground py-1.5 pr-1.5 pl-5 text-background"
    >
      <p className="min-w-0 truncate text-sm font-medium">{offer.message}</p>
      <button
        type="button"
        onClick={() => {
          offer.undo();
          onDismiss();
        }}
        className="mil-press mil-light h-11 shrink-0 cursor-pointer rounded-full bg-background px-4 text-sm font-semibold text-foreground select-none"
      >
        Annulla
      </button>
    </div>
  );
}
