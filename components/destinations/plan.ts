import { localForPoi, type Category, type Destination, type LocalProfile, type Poi } from "./catalog";

/**
 * Builds a day-by-day trip from one destination's points, transfers and
 * locals, and nothing else: every stop, leg and time on the page comes from
 * that data. The visitor's interests pick the points and the cities, the days
 * and the pace decide how much fits.
 */

export type Pace = "relaxed" | "balanced" | "intense";

export type TripPrefs = {
  /** Onboarding interest values, e.g. "food", "nature". */
  interests: string[];
  days: number;
  pace: Pace;
};

export type Leg = { from: string; to: string; mode: string; duration: string };

export type PlannedStop = {
  poi: Poi;
  /** Suggested start, "09:30". */
  start: string;
  /** The local who recommends this point. */
  local: LocalProfile | null;
  /** True when the point matches at least one of the visitor's interests. */
  matched: boolean;
};

export type PlannedDay = {
  day: number;
  city: string;
  /** Travel at the start of the day, in order. Empty when the day stays put. */
  legs: Leg[];
  stops: PlannedStop[];
  /** Where to eat that day: "cibo" points among the stops, or else in the same city. */
  meals: Poi[];
};

export type TripPlan = {
  destinationId: string;
  days: PlannedDay[];
  categories: Category[];
  cities: string[];
};

/** Onboarding interests mapped onto the destination categories. */
const CATEGORIES_FOR: Record<string, Category[]> = {
  food: ["cibo"],
  nature: ["natura"],
  lake: ["natura"],
  art: ["cultura"],
  villages: ["posti_nascosti"],
  crafts: ["cultura", "posti_nascosti"],
  nightlife: ["vita_notturna"],
  photo: ["fotografia"],
};

const HOURS_PER_DAY: Record<Pace, number> = { relaxed: 6, balanced: 8, intense: 10 };
const STOPS_PER_DAY: Record<Pace, number> = { relaxed: 3, balanced: 4, intense: 5 };
const CITIES_FOR_DAYS = [1, 1, 2, 2, 3];
const DAY_START = 9 * 60;
const TRAVEL_START = 8 * 60;
const BETWEEN_STOPS = 30;
/** A second evening point joins only if both fit in one evening: a 4-hour walk and a 21:00 show do not. */
const MAX_EVENING_HOURS = 3.5;

/** The planning details from saved onboarding answers. Three days and a balanced pace when they are missing. */
export function prefsFromAnswers(answers: { interests?: readonly string[]; days?: number; pace?: string } | null | undefined): TripPrefs {
  const pace = answers?.pace;
  return {
    interests: [...(answers?.interests ?? [])],
    days: typeof answers?.days === "number" ? answers.days : 3,
    pace: pace === "relaxed" || pace === "intense" ? pace : "balanced",
  };
}

export function categoriesFor(interests: string[]): Category[] {
  return [...new Set(interests.flatMap((value) => CATEGORIES_FOR[value] ?? []))];
}

export function durationMinutes(text: string): number {
  const range = text.match(/(\d+)\s*-\s*(\d+)\s*h/);
  if (range) return ((Number(range[1]) + Number(range[2])) / 2) * 60;
  const hours = text.match(/(\d+)\s*h(?:\s*(\d+))?/);
  if (hours) return Number(hours[1]) * 60 + Number(hours[2] ?? 0);
  const minutes = text.match(/(\d+)\s*min/);
  return minutes ? Number(minutes[1]) : 60;
}

type Edge = { to: string; leg: Leg; minutes: number };

function graphOf(destination: Destination): Map<string, Edge[]> {
  const graph = new Map<string, Edge[]>(destination.cities.map((city) => [city, []]));
  for (const t of destination.transfers) {
    const minutes = durationMinutes(t.duration);
    graph.get(t.from)?.push({ to: t.to, minutes, leg: { from: t.from, to: t.to, mode: t.mode, duration: t.duration } });
    graph.get(t.to)?.push({ to: t.from, minutes, leg: { from: t.to, to: t.from, mode: t.mode, duration: t.duration } });
  }
  return graph;
}

/** Shortest way between two cities along the listed transfers, hub to hub if there is no direct one. */
function route(graph: Map<string, Edge[]>, from: string, to: string): { minutes: number; legs: Leg[] } | null {
  if (from === to) return { minutes: 0, legs: [] };
  const best = new Map<string, { minutes: number; legs: Leg[] }>([[from, { minutes: 0, legs: [] }]]);
  const open = [from];
  while (open.length) {
    open.sort((a, b) => best.get(a)!.minutes - best.get(b)!.minutes);
    const city = open.shift()!;
    const here = best.get(city)!;
    if (city === to) return here;
    for (const edge of graph.get(city) ?? []) {
      const minutes = here.minutes + edge.minutes;
      const known = best.get(edge.to);
      if (!known || minutes < known.minutes) {
        best.set(edge.to, { minutes, legs: [...here.legs, edge.leg] });
        if (!open.includes(edge.to)) open.push(edge.to);
      }
    }
  }
  return null;
}

type Slot = { rank: number; at: number | null };

/** Where a point's best time falls in the day, and the hour it suggests. */
export function slotOf(bestTime: string | undefined): Slot {
  const text = (bestTime ?? "").toLowerCase();
  if (!text) return { rank: 3, at: null };
  if (/alba/.test(text)) return { rank: 0, at: 6 * 60 };
  if (/mattina presto/.test(text)) return { rank: 1, at: 7 * 60 + 30 };
  if (/mattina/.test(text)) return { rank: 2, at: 9 * 60 };
  if (/pomeriggio/.test(text)) return { rank: 4, at: 14 * 60 };
  if (/tramonto/.test(text)) return { rank: 5, at: 17 * 60 + 30 };
  const hour = text.match(/ore\s*(\d{1,2})/);
  if (hour) return { rank: Number(hour[1]) >= 21 ? 7 : 6, at: Number(hour[1]) * 60 };
  if (/sera|notte/.test(text)) return { rank: 6, at: 19 * 60 };
  return { rank: 3, at: null };
}

function clock(minutes: number): string {
  const m = Math.round(minutes) % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function clampDays(days: number): number {
  return Number.isFinite(days) ? Math.min(Math.max(Math.trunc(days), 1), 4) : 1;
}

export function planTrip(destination: Destination, prefs: TripPrefs): TripPlan {
  const categories = categoriesFor(prefs.interests);
  const days = clampDays(prefs.days);
  const pace: Pace = prefs.pace in HOURS_PER_DAY ? prefs.pace : "balanced";
  const capacity = HOURS_PER_DAY[pace];
  const maxStops = STOPS_PER_DAY[pace];
  const graph = graphOf(destination);

  const score = (poi: Poi) =>
    categories.length ? poi.categories.filter((c) => categories.includes(c)).length : 1;
  const order = new Map(destination.pois.map((poi, i) => [poi.id, i]));
  const ranked = (pois: Poi[]) =>
    [...pois].sort(
      (a, b) =>
        score(b) - score(a) ||
        Number(Boolean(localForPoi(b.id))) - Number(Boolean(localForPoi(a.id))) ||
        order.get(a.id)! - order.get(b.id)!,
    );
  const poisIn = (city: string) => destination.pois.filter((poi) => poi.city === city);
  const value = (city: string) => poisIn(city).reduce((sum, poi) => sum + score(poi), 0);

  const allHours = (city: string) => poisIn(city).reduce((sum, poi) => sum + poi.visitHours, 0);
  const matchedHours = (city: string) =>
    poisIn(city)
      .filter((poi) => score(poi) > 0)
      .reduce((sum, poi) => sum + poi.visitHours, 0);
  /** How many days a city can fill before they run empty. */
  const usefulDays = (city: string) => Math.max(1, Math.ceil(allHours(city) / capacity));

  // Cities: the arrival city, then the best value for the travel it costs.
  // More cities join only while the chosen ones cannot fill the days, and
  // none so far that getting there eats the day.
  const entry = destination.cities[0];
  const paceShift = pace === "intense" ? 1 : pace === "relaxed" ? -1 : 0;
  const maxCities = Math.max(1, Math.min(days, CITIES_FOR_DAYS[days] + paceShift));
  const reach = capacity * 60 * 0.75;
  const chosen = [entry];
  while (chosen.length < days) {
    const filled = chosen.reduce((n, city) => n + usefulDays(city), 0) >= days;
    if (chosen.length >= maxCities && filled) break;
    const options = destination.cities
      .filter((city) => !chosen.includes(city))
      .map((city) => ({ city, minutes: Math.min(...chosen.map((c) => route(graph, c, city)?.minutes ?? Infinity)) }))
      .filter((option) => option.minutes <= reach);
    const worth = (option: { city: string; minutes: number }) => value(option.city) / (1 + option.minutes / 60);
    const valued = options.filter((option) => value(option.city) > 0).sort((a, b) => worth(b) - worth(a));
    const nearest = [...options].sort((a, b) => a.minutes - b.minutes);
    const pick = chosen.length < maxCities && valued.length ? valued[0] : !filled ? (valued[0] ?? nearest[0]) : undefined;
    if (!pick) break;
    chosen.push(pick.city);
  }

  // Visit them nearest first, starting where the trip lands.
  const cities = [entry];
  const left = chosen.slice(1);
  while (left.length) {
    const from = cities[cities.length - 1];
    left.sort((a, b) => (route(graph, from, a)?.minutes ?? Infinity) - (route(graph, from, b)?.minutes ?? Infinity));
    cities.push(left.shift()!);
  }

  // One day per city, extra days where the matching points need them.
  const allotted = new Map(cities.map((city) => [city, 1]));
  for (let extra = days - cities.length; extra > 0; extra--) {
    const need = (city: string, hours: (c: string) => number) => hours(city) / capacity - allotted.get(city)!;
    const open = cities.filter((city) => allotted.get(city)! < usefulDays(city));
    const from = open.length ? open : cities;
    let pick = [...from].sort((a, b) => need(b, matchedHours) - need(a, matchedHours))[0];
    if (need(pick, matchedHours) <= 0) pick = [...from].sort((a, b) => need(b, allHours) - need(a, allHours))[0];
    allotted.set(pick, allotted.get(pick)! + 1);
  }

  const used = new Set<string>();
  const planned: PlannedDay[] = [];
  let previous: string | null = null;

  for (const city of cities) {
    const pool = ranked(poisIn(city));
    const total = allotted.get(city)!;
    for (let d = 0; d < total; d++) {
      const travel = previous && d === 0 ? (route(graph, previous, city) ?? { minutes: 0, legs: [] }) : { minutes: 0, legs: [] };
      const room = capacity - travel.minutes / 60;
      // Early-morning points go to a day without a train when there is one,
      // and to the end of the queue when there is not.
      const early = (poi: Poi) => slotOf(poi.bestTime).rank <= 1;
      const candidates = travel.legs.length ? [...pool.filter((p) => !early(p)), ...pool.filter(early)] : pool;
      const laterDays = total - d - 1;
      // A city with more days ahead spreads its points instead of emptying them on the first.
      const share = Math.max(1, Math.ceil(pool.filter((poi) => !used.has(poi.id)).length / (laterDays + 1)));
      const dayStops = Math.min(maxStops, share);

      const stops: Poi[] = [];
      let hours = 0;
      const evening = (poi: Poi) => slotOf(poi.bestTime).rank >= 6;
      const eveningFree = (poi: Poi) => {
        const booked = stops.filter(evening);
        return !evening(poi) || !booked.length || booked.reduce((n, s) => n + s.visitHours, 0) + poi.visitHours <= MAX_EVENING_HOURS;
      };
      const fits = (poi: Poi) => {
        if (stops.length >= dayStops || !eveningFree(poi)) return false;
        if (travel.legs.length && early(poi) && laterDays > 0) return false;
        return hours + poi.visitHours <= room || (stops.length === 0 && room >= capacity / 2);
      };
      for (const matchedOnly of categories.length ? [true, false] : [false]) {
        for (const poi of candidates) {
          if (used.has(poi.id) || (matchedOnly && score(poi) === 0) || !fits(poi)) continue;
          stops.push(poi);
          used.add(poi.id);
          hours += poi.visitHours;
        }
        // Unmatched points only top up a day that is still thin.
        if (stops.length >= 2 || hours >= room * 0.6) break;
      }

      const cityFood = pool.filter((poi) => poi.categories.includes("cibo"));
      if (!stops.some((poi) => poi.categories.includes("cibo"))) {
        const meal = cityFood.find((poi) => !used.has(poi.id) && eveningFree(poi) && hours + poi.visitHours <= room + 1.5);
        if (meal) {
          stops.push(meal);
          used.add(meal.id);
          hours += meal.visitHours;
        }
      }
      const foodStops = stops.filter((poi) => poi.categories.includes("cibo"));

      const sorted = stops
        .map((poi, i) => ({ poi, i, slot: slotOf(poi.bestTime) }))
        .sort((a, b) => a.slot.rank - b.slot.rank || a.i - b.i);
      let cursor = travel.legs.length
        ? TRAVEL_START + travel.minutes
        : Math.min(DAY_START, sorted[0]?.slot.at ?? DAY_START);
      const timed: PlannedStop[] = sorted.map(({ poi, slot }) => {
        const start = Math.max(cursor, slot.at ?? cursor);
        cursor = start + poi.visitHours * 60 + BETWEEN_STOPS;
        return { poi, start: clock(start), local: localForPoi(poi.id), matched: score(poi) > 0 && categories.length > 0 };
      });

      planned.push({
        day: planned.length + 1,
        city,
        legs: travel.legs,
        stops: timed,
        meals: foodStops.length ? foodStops : cityFood,
      });
      previous = city;
    }
  }

  return { destinationId: destination.id, days: planned, categories, cities };
}
