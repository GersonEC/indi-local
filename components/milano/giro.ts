import { useCallback, useMemo, useState } from "react";
import { creators, type Creator, type Place } from "./milano";
import { profileById, type LevelId } from "./profiles";

export type Stop = { id: string; name: string; tagline: string | null; lat: number; lng: number; localId: string };

export type Giro = {
  stops: Stop[];
  has: (id: string) => boolean;
  toggle: (stop: Stop) => void;
  addMany: (stops: Stop[]) => void;
  remove: (id: string) => void;
  clear: () => void;
};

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

export function useGiro(): Giro {
  const [stops, setStops] = useState<Stop[]>([]);
  const has = useCallback((id: string) => stops.some((s) => s.id === id), [stops]);
  const toggle = useCallback(
    (stop: Stop) =>
      setStops((list) => (list.some((s) => s.id === stop.id) ? list.filter((s) => s.id !== stop.id) : [...list, stop])),
    [],
  );
  const addMany = useCallback(
    (next: Stop[]) => setStops((list) => [...list, ...next.filter((n) => !list.some((s) => s.id === n.id))]),
    [],
  );
  const remove = useCallback((id: string) => setStops((list) => list.filter((s) => s.id !== id)), []);
  const clear = useCallback(() => setStops([]), []);
  return useMemo(() => ({ stops, has, toggle, addMany, remove, clear }), [stops, has, toggle, addMany, remove, clear]);
}
