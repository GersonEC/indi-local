import { localOf, type Stop } from "./giro";
import type { Creator, Place } from "./milano";
import { profileById, type Profile } from "./profiles";

/** Farther than this, two stops are in different cities of a destination. */
const BETWEEN_CITIES_KM = 60;

/** Streets are never a straight line: stretch the crow-flies distance before estimating. */
const DETOUR = 1.3;
const WALK_KMH = 4.5;
const WALK_LIMIT_KM = 2.5;

export type Leg = { km: number; minutes: number; walk: boolean };

export type Tip = { when: string; note: string; heads?: string };

export type ItineraryStop = Stop & { number: number; place: Place; local: Creator; tip: Tip | null; leg: Leg | null };

export type ItineraryLocal = { local: Creator; profile: Profile | undefined; stops: ItineraryStop[] };

export type Itinerary = { stops: ItineraryStop[]; locals: ItineraryLocal[]; km: number };

function crowKm(a: Stop, b: Stop) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function legBetween(a: Stop, b: Stop): Leg {
  const km = crowKm(a, b) * DETOUR;
  const minutes = Math.max(5, Math.round(((km / WALK_KMH) * 60) / 5) * 5);
  return { km, minutes, walk: km <= WALK_LIMIT_KM };
}

function tipFor(localId: string, placeId: string): Tip | null {
  const levels = profileById(localId)?.levels;
  if (!levels) return null;
  for (const level of Object.values(levels)) {
    const stop = level?.stops.find((s) => s.id === placeId);
    if (stop) return { when: stop.when, note: stop.note, heads: stop.heads };
  }
  return null;
}

export function itineraryOf(list: Stop[]): Itinerary {
  const stops = list.flatMap((stop, i): ItineraryStop[] => {
    const local = localOf(stop.localId);
    const place = local.places.find((p) => p.id === stop.id);
    if (!place) return [];
    const leg = i > 0 ? legBetween(list[i - 1], stop) : null;
    return [{ ...stop, number: i + 1, place, local, tip: tipFor(local.id, place.id), leg }];
  });
  const locals: ItineraryLocal[] = [];
  for (const stop of stops) {
    if (stop.local.curated) continue;
    const entry = locals.find((l) => l.local.id === stop.localId);
    if (entry) entry.stops.push(stop);
    else locals.push({ local: stop.local, profile: profileById(stop.localId), stops: [stop] });
  }
  return { stops, locals, km: stops.reduce((sum, s) => sum + (s.leg?.km ?? 0), 0) };
}

export function formatKm(km: number) {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)}\u00a0m`;
  if (km >= 100) return `${new Intl.NumberFormat("it-IT").format(Math.round(km))}\u00a0km`;
  return `${km.toFixed(1).replace(".", ",")}\u00a0km`;
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}\u00a0min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}\u00a0h ${m}\u00a0min` : `${h}\u00a0h`;
}

export function legLabel(leg: Leg) {
  if (leg.km > BETWEEN_CITIES_KM) return `${formatKm(leg.km)} · spostamento tra città`;
  return leg.walk ? `${formatMinutes(leg.minutes)} a piedi · ${formatKm(leg.km)}` : `${formatKm(leg.km)} · meglio coi mezzi`;
}