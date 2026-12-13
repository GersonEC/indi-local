import { categoriesOf } from "./filters";
import { inCore } from "./plan";
import { placeById, placeTokens, rankPlaces, type PlaceHit } from "./search";

/**
 * Changes to an itinerary the visitor already has: drop stops, swap them for
 * similar places, add one. The assistant's `edit_itinerary` tool calls this.
 * Stops are named the way the map shows them: by their number in the
 * itinerary, counting across days, or by name.
 */

export type EditRequest = {
  /** Stops to take out: numbers ("3, 4") or names. */
  remove?: string;
  /** Stops to swap for similar places: numbers or names. */
  replace?: string;
  /** What to add, in words: "a rooftop bar", "coffee". */
  add?: string;
  /** Steers what the swapped-in places are like, in words. */
  like?: string;
  /** How many stops to drop without saying which: the ones that cost the most walking go first. */
  trim?: number;
};

export type EditResult = {
  days: PlaceHit[][];
  removed: PlaceHit[];
  /** What each swap took out and put in. */
  swapped: { out: PlaceHit; in: PlaceHit }[];
  added: PlaceHit[];
  /** What was asked for and could not be done, in words for the agent. */
  problems: string[];
};

function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Splits "3, 4 and Gesto" into its parts. */
function partsOf(list: string | undefined): string[] {
  return (list ?? "")
    .split(/,|;|\band\b|\be\b|&|\//i)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** The places a list points at: "3" is the third stop, anything else is matched against names. */
function resolve(list: string | undefined, flat: PlaceHit[], problems: string[]): PlaceHit[] {
  const found: PlaceHit[] = [];
  for (const part of partsOf(list)) {
    const number = /^(?:n\.?|no\.?|#|stop|tappa)?\s*(\d+)$/i.exec(part);
    const place = number
      ? flat[Number(number[1]) - 1]
      : flat.find((candidate) => normalise(candidate.name).includes(normalise(part)) || normalise(part).includes(normalise(candidate.name)));
    if (!place) problems.push(`There is no stop "${part}" in the itinerary, which has ${flat.length} stops.`);
    else if (!found.includes(place)) found.push(place);
  }
  return found;
}

function distance(a: PlaceHit, b: PlaceHit): number {
  const dLat = a.lat - b.lat;
  const dLng = (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/**
 * Places like this one, best first: the ones that share its themes (food,
 * nightlife, nature...) and are near it. Words in `like` count too, and when
 * given they must match.
 */
export function similarPlaces(place: PlaceHit, exclude: ReadonlySet<string>, like?: string): PlaceHit[] {
  const wanted = new Set(categoriesOf(place.id));
  const tokens = placeTokens(like);
  const ranked = rankPlaces(place.city, tokens);
  const pool = tokens.length > 0 ? ranked : ranked.map((match) => ({ ...match, score: 0 }));
  const best = Math.max(1, ...pool.map((match) => match.score));
  const open = pool.filter(({ hit }) => hit.id !== place.id && !exclude.has(hit.id));
  // A swap stays where the place is: in the city for a place in the city, out of it for one that is not.
  const there = open.filter(({ hit }) => inCore(hit.city, hit) === inCore(place.city, place));
  return (there.length > 0 ? there : open)
    .map(({ hit, score }) => {
      const shared = categoriesOf(hit.id).filter((id) => wanted.has(id)).length;
      // About 5 km is "near"; the same guide is a small nudge, as their places go together.
      const near = Math.max(0, 1 - distance(place, hit) / 0.05);
      const sameWords = tokens.length > 0 ? (3 * score) / best : 0;
      return { hit, value: 2 * shared + 1.5 * near + sameWords + (hit.localId === place.localId ? 0.25 : 0) };
    })
    .sort((a, b) => b.value - a.value)
    .map(({ hit }) => hit);
}

/** Where a new place costs the least walking: the day and the position in it. */
function cheapestSlot(days: PlaceHit[][], place: PlaceHit): { day: number; at: number } {
  let best = { day: 0, at: days[0]?.length ?? 0, cost: Infinity };
  days.forEach((stops, day) => {
    for (let at = 0; at <= stops.length; at++) {
      const before = stops[at - 1];
      const after = stops[at];
      const cost =
        before && after
          ? distance(before, place) + distance(place, after) - distance(before, after)
          : distance(before ?? after ?? place, place);
      if (cost < best.cost) best = { day, at, cost };
    }
  });
  return best;
}

/** The length of a day's walk, stop to stop. */
function walk(stops: PlaceHit[]): number {
  let total = 0;
  for (let i = 1; i < stops.length; i++) total += distance(stops[i - 1], stops[i]);
  return total;
}

/** The stop whose removal shortens the walk the most, never emptying the last day that has stops. */
function costliestStop(days: PlaceHit[][]): PlaceHit | null {
  let best: { place: PlaceHit; saved: number } | null = null;
  for (const stops of days) {
    stops.forEach((place, i) => {
      const saved = walk(stops) - walk([...stops.slice(0, i), ...stops.slice(i + 1)]);
      if (!best || saved > best.saved) best = { place, saved };
    });
  }
  return (best as { place: PlaceHit } | null)?.place ?? null;
}

/** Applies the edit to the itinerary, day by day, and says what changed. */
export function editItinerary(days: PlaceHit[][], request: EditRequest): EditResult {
  const problems: string[] = [];
  const flat = days.flat();
  const result: EditResult = { days: days.map((stops) => [...stops]), removed: [], swapped: [], added: [], problems };

  const removed = resolve(request.remove, flat, problems);
  const swapped = resolve(request.replace, flat, problems).filter((place) => !removed.includes(place));

  result.removed = removed;
  const taken = new Set(flat.map((place) => place.id));
  for (const out of swapped) {
    const [replacement] = similarPlaces(out, taken, request.like);
    if (!replacement) {
      problems.push(`Nothing on the map is similar to ${out.name} and not already in the itinerary.`);
      continue;
    }
    taken.add(replacement.id);
    result.days = result.days.map((stops) => stops.map((place) => (place.id === out.id ? replacement : place)));
    result.swapped.push({ out, in: replacement });
  }
  result.days = result.days.map((stops) => stops.filter((place) => !removed.includes(place)));

  const trim = Math.min(Math.max(Math.trunc(Number(request.trim)) || 0, 0), 10);
  for (let i = 0; i < trim; i++) {
    const total = result.days.reduce((sum, stops) => sum + stops.length, 0);
    if (total <= 1) break;
    const victim = costliestStop(result.days);
    if (!victim) break;
    result.days = result.days.map((stops) => stops.filter((place) => place !== victim));
    result.removed.push(victim);
  }

  if (request.add?.trim()) {
    const tokens = placeTokens(request.add);
    const [match] = rankPlaces(flat[0]?.city ?? "", tokens)
      .filter(({ hit }) => !taken.has(hit.id) && !removed.includes(hit))
      .sort((a, b) => b.score - a.score || Number(inCore(b.hit.city, b.hit)) - Number(inCore(a.hit.city, a.hit)));
    if (!match) problems.push(`Nothing on the map matches "${request.add.trim()}" that is not already in the itinerary.`);
    else {
      const live = result.days.filter((stops) => stops.length > 0);
      if (live.length === 0) result.days = [[match.hit]];
      else {
        const { day, at } = cheapestSlot(live, match.hit);
        live[day].splice(at, 0, match.hit);
        result.days = live;
      }
      result.added.push(match.hit);
    }
  }
  result.days = result.days.filter((stops) => stops.length > 0);
  if (!request.remove?.trim() && !request.replace?.trim() && !request.add?.trim() && !(Number(request.trim) > 0)) {
    problems.push("Nothing to change: say which stops to remove or replace, what to add, or how many stops to drop.");
  }
  return result;
}

/** A place by id, for rebuilding an itinerary from the stops the map stores. */
export function placesOf(days: { id: string }[][]): PlaceHit[][] {
  return days.map((stops) => stops.flatMap((stop) => placeById(stop.id) ?? []));
}
