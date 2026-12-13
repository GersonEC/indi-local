"use client";

import { useSyncExternalStore } from "react";

/**
 * Reading a written reply aloud. One reply speaks at a time: asking for
 * another, or for the same one again, stops the first.
 */

const SPEAK_ENDPOINT = "/api/elevenlabs/speak";

export type SpeechState = "idle" | "loading" | "playing";

let current: { id: string; state: "loading" | "playing" } | null = null;
let audio: HTMLAudioElement | null = null;
let abort: AbortController | null = null;
const listeners = new Set<() => void>();

function set(next: typeof current) {
  current = next;
  for (const listener of listeners) listener();
}

/** What is said, without the markdown marks a voice would read out. */
function plain(text: string): string {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function stopSpeech() {
  abort?.abort();
  abort = null;
  if (audio) {
    audio.pause();
    URL.revokeObjectURL(audio.src);
    audio = null;
  }
  set(null);
}

/** Reads the reply aloud, or stops it if it is the one being read. */
export async function toggleSpeech(id: string, text: string) {
  const wasThis = current?.id === id;
  stopSpeech();
  if (wasThis) return;

  const controller = new AbortController();
  abort = controller;
  set({ id, state: "loading" });
  try {
    const response = await fetch(SPEAK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: plain(text) }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("The reply could not be read aloud.");
    const blob = await response.blob();
    if (controller.signal.aborted) return;
    const player = new Audio(URL.createObjectURL(blob));
    audio = player;
    player.onended = () => {
      if (audio === player) stopSpeech();
    };
    await player.play();
    if (audio === player) set({ id, state: "playing" });
  } catch {
    if (abort === controller) stopSpeech();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSpeechState(id: string): SpeechState {
  return useSyncExternalStore(
    subscribe,
    () => (current?.id === id ? current.state : "idle"),
    () => "idle",
  );
}
