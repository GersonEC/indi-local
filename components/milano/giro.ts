import { useCallback, useMemo, useSyncExternalStore } from "react";
import { cityData, everyone } from "./city-data";
import type { Creator, Place } from "./milano";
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
  /** Puts back an itinerary as it was, for undo. Unlike `replaceAll`, it leaves the previous one alone. */
  restore: (stops: Stop[]) => void;
  remove: (id: string) => void;
  /** Moves a stop one place earlier (-1) or later (1) in the itinerary. */
  move: (id: string, by: -1 | 1) => void;
  clear: () => void;
};

/** True when both lists hold the same places in the same order. */
export function sameStops(a: Stop[], b: Stop[]): boolean {
  return a.length === b.length && a.every((stop, i) => stop.id === b[i].id);
}

export function localOf(id: string): Creator {
  return everyone.find((item) => item.id === id) ?? everyone[0];
}

export function stopOf(localId: string, place: Place): Stop {
  return { id: place.id, name: place.name, tagline: place.tagline, lat: place.lat, lng: place.lng, localId };
}

export function percorsoStops(localId: string, level: LevelId): Stop[] {
  const stops = profileById(localId)?.levels[level]?.stops ?? [];
  return stops.map((s) => ({ id: s.id, name: s.name, tagline: s.tagline, lat: s.lat, lng: s.lng, localId }));
}

const EMPTY: Stop[] = [];

type Saved = { raw: string | null; stops: Stop[] };

/** Each map keeps its own itinerary, and the one it replaced, in local storage. */
type Store = {
  key: string;
  previousKey: string;
  creators: Creator[];
  current: Saved;
  previous: Saved;
  listeners: Set<() => void>;
};

const stores = new Map<string, Store>();

function storeFor(city: string): Store {
  let store = stores.get(city);
  if (!store) {
    const key = `indi:${city}:itinerario`;
    store = {
      key,
      previousKey: `${key}:precedente`,
      creators: cityData(city)?.creators ?? [],
      current: { raw: null, stops: EMPTY },
      previous: { raw: null, stops: EMPTY },
      listeners: new Set(),
    };
    stores.set(city, store);
  }
  return store;
}

function parse(store: Store, raw: string | null): Stop[] {
  if (!raw) return EMPTY;
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return EMPTY;
    return saved.flatMap((item) => {
      const local = store.creators.find((c) => c.id === item?.localId);
      const place = local?.places.find((p) => p.id === item?.id);
      return local && place ? [stopOf(local.id, place)] : [];
    });
  } catch {
    return EMPTY;
  }
}

function load(store: Store, which: "current" | "previous"): Stop[] {
  const key = which === "current" ? store.key : store.previousKey;
  let raw = store[which].raw;
  try {
    raw = window.localStorage.getItem(key);
  } catch {}
  if (raw !== store[which].raw) store[which] = { raw, stops: parse(store, raw) };
  return store[which].stops;
}

function save(store: Store, which: "current" | "previous", stops: Stop[]) {
  const raw = JSON.stringify(stops.map((s) => ({ id: s.id, localId: s.localId })));
  try {
    window.localStorage.setItem(which === "current" ? store.key : store.previousKey, raw);
  } catch {}
  store[which] = { raw, stops };
  if (which === "current") store.listeners.forEach((listener) => listener());
}

/** The visitor's itinerary on the map of `city`. */
export function useGiro(city: string): Giro {
  const store = storeFor(city);
  const subscribe = useCallback(
    (listener: () => void) => {
      store.listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === store.key || event.key === store.previousKey) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        store.listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
    [store],
  );
  const read = useCallback(() => load(store, "current"), [store]);
  const readPrevious = useCallback(() => load(store, "previous"), [store]);
  const saved = useSyncExternalStore(subscribe, read, () => null);
  const previous = useSyncExternalStore(subscribe, readPrevious, () => null) ?? EMPTY;
  const stops = saved ?? EMPTY;
  const has = useCallback((id: string) => stops.some((s) => s.id === id), [stops]);
  const toggle = useCallback(
    (stop: Stop) => {
      const list = read();
      save(store, "current", list.some((s) => s.id === stop.id) ? list.filter((s) => s.id !== stop.id) : [...list, stop]);
    },
    [store, read],
  );
  const addMany = useCallback(
    (next: Stop[]) => {
      const list = read();
      save(store, "current", [...list, ...next.filter((n) => !list.some((s) => s.id === n.id))]);
    },
    [store, read],
  );
  const replaceAll = useCallback(
    (next: Stop[]) => {
      const current = read();
      const unique = next.filter((stop, i) => next.findIndex((other) => other.id === stop.id) === i);
      // What was there is kept, so the visitor can get it back.
      if (current.length > 0 && !sameStops(current, unique)) save(store, "previous", current);
      save(store, "current", unique);
    },
    [store, read],
  );
  const swapWithPrevious = useCallback(() => {
    const current = read();
    const before = readPrevious();
    save(store, "previous", current);
    save(store, "current", before);
  }, [store, read, readPrevious]);
  const restore = useCallback((stops: Stop[]) => save(store, "current", stops), [store]);
  const remove = useCallback((id: string) => save(store, "current", read().filter((s) => s.id !== id)), [store, read]);
  const move = useCallback(
    (id: string, by: -1 | 1) => {
      const list = [...read()];
      const from = list.findIndex((s) => s.id === id);
      const to = from + by;
      if (from < 0 || to < 0 || to >= list.length) return;
      [list[from], list[to]] = [list[to], list[from]];
      save(store, "current", list);
    },
    [store, read],
  );
  const clear = useCallback(() => save(store, "current", EMPTY), [store]);
  return useMemo(
    () => ({ stops, ready: saved !== null, has, toggle, addMany, replaceAll, previous, swapWithPrevious, restore, remove, move, clear }),
    [stops, saved, has, toggle, addMany, replaceAll, previous, swapWithPrevious, restore, remove, move, clear],
  );
}
