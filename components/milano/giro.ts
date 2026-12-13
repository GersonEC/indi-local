import { useCallback, useMemo, useSyncExternalStore } from "react";
import { creators, type Creator, type Place } from "./milano";
import { profileById, type LevelId } from "./profiles";

export type Stop = { id: string; name: string; tagline: string | null; lat: number; lng: number; localId: string };

export type Giro = {
  stops: Stop[];
  /** False until the saved itinerary has been read on the client. */
  ready: boolean;
  has: (id: string) => boolean;
  toggle: (stop: Stop) => void;
  addMany: (stops: Stop[]) => void;
  /** Makes these stops the whole itinerary, in this order. */
  replaceAll: (stops: Stop[]) => void;
  /** The itinerary that `replaceAll` pushed aside, so replacing it is never a loss. */
  previous: Stop[];
  /** Brings the previous itinerary back, and keeps the current one as the new previous. */
  swapWithPrevious: () => void;
  remove: (id: string) => void;
  clear: () => void;
};

/** True when both lists hold the same places in the same order. */
export function sameStops(a: Stop[], b: Stop[]): boolean {
  return a.length === b.length && a.every((stop, i) => stop.id === b[i].id);
}

export function localOf(id: string): Creator {
  return creators.find((item) => item.id === id) ?? creators[0];
}

export function stopOf(localId: string, place: Place): Stop {
  return { id: place.id, name: place.name, tagline: place.tagline, lat: place.lat, lng: place.lng, localId };
}

export function percorsoStops(localId: string, level: LevelId): Stop[] {
  const stops = profileById(localId)?.levels[level]?.stops ?? [];
  return stops.map((s) => ({ id: s.id, name: s.name, tagline: s.tagline, lat: s.lat, lng: s.lng, localId }));
}

const KEY = "indi:milano:itinerario";
const PREVIOUS_KEY = "indi:milano:itinerario:precedente";
const EMPTY: Stop[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; stops: Stop[] } = { raw: null, stops: EMPTY };
let previousCache: { raw: string | null; stops: Stop[] } = { raw: null, stops: EMPTY };

function parse(raw: string | null): Stop[] {
  if (!raw) return EMPTY;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return EMPTY;
    return saved.flatMap((item) => {
      const local = creators.find((c) => c.id === item?.localId);
      const place = local?.places.find((p) => p.id === item?.id);
      return local && place ? [stopOf(local.id, place)] : [];
    });
  } catch {
    return EMPTY;
  }
}

function read(): Stop[] {
  let raw = cache.raw;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {}
  if (raw !== cache.raw) cache = { raw, stops: parse(raw) };
  return cache.stops;
}

function readPrevious(): Stop[] {
  let raw = previousCache.raw;
  try {
    raw = window.localStorage.getItem(PREVIOUS_KEY);
  } catch {}
  if (raw !== previousCache.raw) previousCache = { raw, stops: parse(raw) };
  return previousCache.stops;
}

function writePrevious(stops: Stop[]) {
  const raw = JSON.stringify(stops.map((s) => ({ id: s.id, localId: s.localId })));
  try {
    window.localStorage.setItem(PREVIOUS_KEY, raw);
  } catch {}
  previousCache = { raw, stops };
}

function write(stops: Stop[]) {
  const raw = JSON.stringify(stops.map((s) => ({ id: s.id, localId: s.localId })));
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {}
  cache = { raw, stops };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === PREVIOUS_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useGiro(): Giro {
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const previous = useSyncExternalStore(subscribe, readPrevious, () => null) ?? EMPTY;
  const stops = saved ?? EMPTY;
  const has = useCallback((id: string) => stops.some((s) => s.id === id), [stops]);
  const toggle = useCallback((stop: Stop) => {
    const list = read();
    write(list.some((s) => s.id === stop.id) ? list.filter((s) => s.id !== stop.id) : [...list, stop]);
  }, []);
  const addMany = useCallback((next: Stop[]) => {
    const list = read();
    write([...list, ...next.filter((n) => !list.some((s) => s.id === n.id))]);
  }, []);
  const replaceAll = useCallback((next: Stop[]) => {
    const current = read();
    const unique = next.filter((stop, i) => next.findIndex((other) => other.id === stop.id) === i);
    // What was there is kept, so the visitor can get it back.
    if (current.length > 0 && !sameStops(current, unique)) writePrevious(current);
    write(unique);
  }, []);
  const swapWithPrevious = useCallback(() => {
    const current = read();
    const before = readPrevious();
    writePrevious(current);
    write(before);
  }, []);
  const remove = useCallback((id: string) => write(read().filter((s) => s.id !== id)), []);
  const clear = useCallback(() => write(EMPTY), []);
  return useMemo(
    () => ({ stops, ready: saved !== null, has, toggle, addMany, replaceAll, previous, swapWithPrevious, remove, clear }),
    [stops, saved, has, toggle, addMany, replaceAll, previous, swapWithPrevious, remove, clear],
  );
}
