import { useMemo, useSyncExternalStore } from "react";
import { initialAnswers, tripCity, type Answers, type SavedProfile } from "./copy";

const KEY = "indi:onboarding";
const listeners = new Set<() => void>();

function asStringList(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item): item is string => typeof item === "string");
}

function normalizeAnswers(value: unknown): Answers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Partial<Answers>;
  return {
    ...initialAnswers,
    ...raw,
    interests: asStringList(raw.interests, []) as Answers["interests"],
    offers: asStringList(raw.offers, []) as Answers["offers"],
    languages: asStringList(raw.languages, initialAnswers.languages),
    availability: asStringList(raw.availability, []) as Answers["availability"],
    groupSize: typeof raw.groupSize === "number" ? raw.groupSize : initialAnswers.groupSize,
    from: typeof raw.from === "string" ? raw.from : "",
    to: typeof raw.to === "string" ? raw.to : "",
    area: typeof raw.area === "string" ? raw.area : "",
    secret: typeof raw.secret === "string" ? raw.secret : "",
    socialUrl: typeof raw.socialUrl === "string" ? raw.socialUrl : "",
    videoName: typeof raw.videoName === "string" ? raw.videoName : "",
    name: typeof raw.name === "string" ? raw.name : "",
    contact: typeof raw.contact === "string" ? raw.contact : "",
    channel: raw.channel === "whatsapp" ? "whatsapp" : "email",
    consent: raw.consent === true,
    undecided: raw.undecided === true,
    city: tripCity({ city: typeof raw.city === "string" ? raw.city : undefined })?.slug,
  };
}

function parse(raw: string | null): SavedProfile | null {
  if (!raw) return null;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== "object") return null;
    const { answers, index } = saved as Partial<SavedProfile>;
    const normalized = normalizeAnswers(answers);
    if (!normalized) return null;
    return { answers: normalized, index: typeof index === "number" && Number.isInteger(index) && index >= 0 ? index : 0 };
  } catch {
    return null;
  }
}

function read(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function saveProfile(profile: SavedProfile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {}
  notify();
}

export function resetProfile() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function loadSavedProfile(): SavedProfile | null {
  return parse(read());
}

/** `undefined` until the browser's saved profile has been read; `null` when there is none. */
export function useSavedProfile(): SavedProfile | null | undefined {
  const raw = useSyncExternalStore(subscribe, read, () => undefined);
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}
