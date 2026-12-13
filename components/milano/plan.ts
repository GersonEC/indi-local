import { cityData } from "./city-data";
import type { Stop } from "./giro";
import { legBetween } from "./itinerary";
import { interestKeywords, interestLabels, type TripPreferences } from "./preferences";
import { placeTokens, rankPlaces, type PlaceHit } from "./search";

/**
 * Builds an itinerary from what a visitor asks for, filling in what they did
 * not say from their saved interests. Everything comes from the places on the
 * map, so the plan can be added straight to the itinerary page.
 */

export type Slot = "morning" | "afternoon" | "evening";

export type PlanStop = {
  place: PlaceHit;
  /** The stop as the itinerary page stores it. */
  stop: Stop;
  slot: Slot;
};

/** How far and how long it takes to get between a day's stops, not counting the time spent at them. */
export type Travel = { km: number; minutes: number };

export type PlanDay = { day: number; stops: PlanStop[]; travel: Travel };

export type Plan = {
  /** The slug of the map the plan was made on. */
  city: string;
  days: PlanDay[];
  /** The days added up. The trip back to the start each morning is not counted. */
  travel: Travel;
  stops: PlanStop[];
  /** What the plan is built on, for the card and for the agent to say. */
  basedOn: string[];
  /** True when the interests came from the visitor's saved profile. */
  fromProfile: boolean;
  /** How full the days are, as asked or as saved. */
  pace: "relaxed" | "balanced" | "intense";
  /** How many days were wanted. The plan has fewer when the map has too few matches. */
  daysWanted: number;
  /** False when nothing on the map matched what was asked, and the plan is general highlights instead. */
  matched: boolean;
};

export type PlanRequest = {
  /** Keywords from the visitor: what they like. Empty means use the profile. */
  interests?: string;
  days?: number;
  pace?: string;
  /** How many places a day has, 1 to 6. Wins over `pace`, which only sets a usual number. */
  stopsPerDay?: number;
  /** Only this guide's places, by name or id. */
  local?: string;
};

const STOPS_PER_DAY = { relaxed: 3, balanced: 4, intense: 5 } as const;
const MAX_STOPS = 12;
const MAX_DAYS = 4;
const MAX_PER_DAY = 6;

/** True when the place is in the area a trip on this map stays in. A map without one keeps everything. */
export function inCore(city: string, place: PlaceHit): boolean {
  const core = cityData(city)?.core;
  return !core || (Math.abs(place.lat - core.lat) < core.dLat && Math.abs(place.lng - core.lng) < core.dLng);
}

const SLOT_ORDER: Record<Slot, number> = { morning: 0, afternoon: 1, evening: 2 };

/** When in the day a place fits: the guide's own tip first, then what it is. */
function slotOf(place: PlaceHit): Slot {
  const when = (place.when ?? "").toLowerCase();
  if (/mattin|colazione/.test(when)) return "morning";
  if (/pomeriggio/.test(when)) return "afternoon";
  if (/tramonto|sera|notte/.test(when)) return "evening";
  const text = `${place.name} ${place.tagline ?? ""} ${place.body}`.toLowerCase();
  if (/breakfast|brunch|cappuccino|cornetto|coffee/.test(text)) return "morning";
  if (/cocktail|dance|night|drinks|dinner|rooftop|sunset|golden-hour|listening bar/.test(text)) return "evening";
  return "afternoon";
}

function distance(a: PlaceHit, b: PlaceHit): number {
  const dLat = a.lat - b.lat;
  const dLng = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/** Visits the places in a walkable order: each next stop is the nearest one left. */
function nearestFirst(places: PlaceHit[]): PlaceHit[] {
  const left = [...places];
  const route: PlaceHit[] = [];
  let current = left.shift();
  while (current) {
    route.push(current);
    let nearest = -1;
    for (let i = 0; i < left.length; i++) {
      if (nearest === -1 || distance(current, left[i]) < distance(current, left[nearest])) nearest = i;
    }
    current = nearest === -1 ? undefined : left.splice(nearest, 1)[0];
  }
  return route;
}

/** What it costs, in degrees of walking (about 3 km), to visit a later part of the day before an earlier one. */
const OUT_OF_ORDER = 0.03;

/**
 * Orders one day: morning places before evening ones where that is cheap, but
 * never at the price of crossing the city back and forth. A day has at most
 * five stops, so every order can be tried.
 */
function orderDay(places: PlaceHit[]): PlaceHit[] {
  let best = places;
  let bestCost = Infinity;
  const visit = (rest: PlaceHit[], order: PlaceHit[]) => {
    if (rest.length === 0) {
      let cost = 0;
      for (let i = 1; i < order.length; i++) cost += distance(order[i - 1], order[i]);
      for (let i = 0; i < order.length; i++) {
        for (let j = i + 1; j < order.length; j++) {
          if (SLOT_ORDER[slotOf(order[i])] > SLOT_ORDER[slotOf(order[j])]) cost += OUT_OF_ORDER;
        }
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = order;
      }
      return;
    }
    rest.forEach((place, i) => visit([...rest.slice(0, i), ...rest.slice(i + 1)], [...order, place]));
  };
  visit(places, []);
  return best;
}

/** Short hops are walked; longer ones take public transport, about 20 km/h with ten minutes of waiting. */
const TRANSIT_KMH = 20;
const TRANSIT_WAIT_MIN = 10;

export function travelOf(stops: Stop[]): Travel {
  let km = 0;
  let minutes = 0;
  for (let i = 1; i < stops.length; i++) {
    const leg = legBetween(stops[i - 1], stops[i]);
    km += leg.km;
    minutes += leg.walk ? leg.minutes : Math.round((TRANSIT_WAIT_MIN + (leg.km / TRANSIT_KMH) * 60) / 5) * 5;
  }
  return { km, minutes };
}

export function asStop(place: PlaceHit): Stop {
  return { id: place.id, name: place.name, tagline: place.tagline, lat: place.lat, lng: place.lng, localId: place.localId };
}

function clampDays(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(Math.max(Math.trunc(value), 1), MAX_DAYS);
}

function paceOf(value: string | null | undefined): keyof typeof STOPS_PER_DAY | null {
  return value === "relaxed" || value === "balanced" || value === "intense" ? value : null;
}

export function buildPlan(city: string, request: PlanRequest, saved: TripPreferences | null): Plan {
  const asked = placeTokens(request.interests);
  const useProfile = asked.length === 0 && saved !== null;
  const tokens = useProfile ? placeTokens(interestKeywords(saved.interests)) : asked;

  const days = clampDays(request.days) ?? clampDays(saved?.days) ?? 1;
  const pace = paceOf(request.pace) ?? saved?.pace ?? "balanced";
  const perDay =
    typeof request.stopsPerDay === "number" && Number.isFinite(request.stopsPerDay)
      ? Math.min(Math.max(Math.trunc(request.stopsPerDay), 1), MAX_PER_DAY)
      : STOPS_PER_DAY[pace];
  const wanted = Math.min(days * perDay, MAX_STOPS);

  let ranked = rankPlaces(city, tokens, request.local);
  let matched = true;
  if (tokens.length > 0 && ranked.length === 0) {
    // Nothing matches those words: fall back to the profile, then to highlights.
    matched = false;
    ranked = rankPlaces(city, saved ? placeTokens(interestKeywords(saved.interests)) : [], request.local);
    if (ranked.length === 0) ranked = rankPlaces(city, [], request.local);
  }
  const noInterests = tokens.length === 0 || !matched;
  // With no interests to go on, start with the places that have a video.
  const ordered = noInterests && ranked.every((match) => match.score === 0)
    ? [...ranked].sort((a, b) => Number(b.hit.poster !== null) - Number(a.hit.poster !== null))
    : ranked;
  // A trip in the city stays in the city, unless there are too few places in it.
  const candidates = [...ordered.filter((match) => inCore(city, match.hit)), ...ordered.filter((match) => !inCore(city, match.hit))];
  const picked = candidates.slice(0, wanted).map((match) => match.hit);

  const route = nearestFirst(picked);
  const dayCount = Math.max(1, Math.ceil(route.length / perDay));
  const planDays: PlanDay[] = [];
  for (let i = 0; i < dayCount; i++) {
    const chunk = route.slice(i * perDay, (i + 1) * perDay);
    if (chunk.length === 0) continue;
    // A day reads morning to evening where the walk allows it.
    const stops = orderDay(chunk).map((place): PlanStop => ({ place, stop: asStop(place), slot: slotOf(place) }));
    planDays.push({ day: planDays.length + 1, stops, travel: travelOf(stops.map((entry) => entry.stop)) });
  }

  const basedOn = !matched
    ? []
    : useProfile
      ? interestLabels(saved.interests)
      : request.interests?.trim()
        ? [request.interests.trim()]
        : [];
  const travel = planDays.reduce((sum, day) => ({ km: sum.km + day.travel.km, minutes: sum.minutes + day.travel.minutes }), { km: 0, minutes: 0 });
  return { city, days: planDays, travel, stops: planDays.flatMap((day) => day.stops), basedOn, fromProfile: useProfile && matched, pace, daysWanted: days, matched };
}

/**
 * A plan around places that were already chosen, in the order given, for when
 * an itinerary is edited rather than made again. Slots and travel are worked
 * out again; what the plan is based on is kept from the plan it came from.
 */
export function planFromPlaces(city: string, days: PlaceHit[][], like?: Pick<Plan, "basedOn" | "fromProfile" | "pace" | "matched"> | null): Plan {
  const planDays: PlanDay[] = days
    .filter((places) => places.length > 0)
    .map((places, i) => {
      const stops = places.map((place): PlanStop => ({ place, stop: asStop(place), slot: slotOf(place) }));
      return { day: i + 1, stops, travel: travelOf(stops.map((entry) => entry.stop)) };
    });
  const travel = planDays.reduce((sum, day) => ({ km: sum.km + day.travel.km, minutes: sum.minutes + day.travel.minutes }), { km: 0, minutes: 0 });
  return {
    city,
    days: planDays,
    travel,
    stops: planDays.flatMap((day) => day.stops),
    basedOn: like?.basedOn ?? [],
    fromProfile: like?.fromProfile ?? false,
    pace: like?.pace ?? "balanced",
    daysWanted: planDays.length,
    matched: like?.matched ?? true,
  };
}
