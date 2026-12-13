import { everyone } from "./city-data";
import { LEVELS, allProfiles, average, fromPrice, hasScore, profileById, reviewCount } from "./profiles";

/**
 * Searches the places on a city's map. The chat assistant's
 * `search_places` tool calls this, and the answer both renders as place cards
 * in the chat and goes back to the agent so it can talk about the results.
 */

/** A place as the chat shows it: plain data, safe to send to the agent. */
export type PlaceHit = {
  id: string;
  name: string;
  tagline: string | null;
  body: string;
  localId: string;
  localName: string;
  theme: string;
  /** The slug of the map the place is on. */
  city: string;
  /** Poster of the place's video, when its local uploaded one. */
  poster: string | null;
  /** The best time to go, when a local's route mentions the place. */
  when: string | null;
  /** The local's tip for the place, when a route mentions it. */
  note: string | null;
  lat: number;
  lng: number;
};

type Indexed = PlaceHit & {
  /** Normalised words with the weight of the field they came from. */
  fields: { weight: number; words: string[] }[];
};

const WEIGHT = { name: 5, local: 3, tagline: 3, body: 2, extra: 1 } as const;

/** A match must score at least this share of the best match to be kept. */
const RELEVANCE_FLOOR = 0.4;

export const DEFAULT_LIMIT = 4;
export const MAX_LIMIT = 6;

/** Words that carry no search meaning, in English and Italian. */
const STOP_WORDS = new Set([
  "a", "an", "and", "any", "are", "at", "best", "can", "do", "find", "for", "get", "give", "go", "good",
  "have", "i", "in", "is", "it", "me", "milan", "milano", "near", "nice", "of", "on", "or", "place",
  "places", "recommend", "show", "some", "something", "spot", "spots", "tell", "the", "to", "want",
  "where", "with", "you",
  "un", "una", "il", "lo", "la", "le", "i", "gli", "di", "da", "in", "con", "per", "dove", "posto", "posti",
]);

function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function wordsOf(text: string): string[] {
  return normalise(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** "bars" and "bar" should find each other. */
function stem(word: string): string {
  return word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
}

const INDEX: Indexed[] = everyone.flatMap((local) => {
  const profile = profileById(local.id);
  return local.places.map((place): Indexed => {
    const stop = profile
      ? LEVELS.map((level) => profile.levels[level.id]?.stops.find((s) => s.id === place.id)).find(Boolean)
      : undefined;
    return {
      id: place.id,
      name: place.name,
      tagline: place.tagline,
      body: place.body,
      localId: local.id,
      localName: local.name,
      theme: local.theme,
      city: local.city,
      poster: local.videos.find((video) => video.id === place.id)?.poster ?? null,
      when: stop?.when ?? place.when ?? null,
      note: stop?.note ?? null,
      lat: place.lat,
      lng: place.lng,
      fields: [
        { weight: WEIGHT.name, words: wordsOf(place.name) },
        { weight: WEIGHT.local, words: wordsOf(`${local.name} ${local.theme}`) },
        { weight: WEIGHT.tagline, words: wordsOf(place.tagline ?? "") },
        { weight: WEIGHT.body, words: wordsOf(place.body) },
        { weight: WEIGHT.extra, words: wordsOf(`${profile?.area ?? ""} ${stop?.when ?? ""} ${stop?.note ?? ""}`) },
      ],
    };
  });
});

function score(entry: { fields: { weight: number; words: string[] }[] }, tokens: string[]): number {
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const field of entry.fields) {
      if (field.weight > best && field.words.some((word) => word.startsWith(token))) best = field.weight;
    }
    total += best;
  }
  return total;
}

function toHit(entry: Indexed): PlaceHit {
  const { id, name, tagline, body, localId, localName, theme, city, poster, when, note, lat, lng } = entry;
  return { id, name, tagline, body, localId, localName, theme, city, poster, when, note, lat, lng };
}

const BY_ID = new Map(INDEX.map((entry) => [entry.id, entry]));

/** The place with this id, wherever it is on the maps. */
export function placeById(id: string): PlaceHit | null {
  const entry = BY_ID.get(id);
  return entry ? toHit(entry) : null;
}

export type PlaceQuery = {
  /** The map to search, by slug. */
  city: string;
  /** Keywords: what the visitor wants (coffee, rooftop, books, a park...). */
  query?: string;
  /** Only the places of this local, by name or id. */
  local?: string;
  limit?: number;
};

/**
 * The places that best match the query, best first. With no keywords it
 * returns places in map order, so "what does Iris suggest?" works with only
 * `local`. A query with no match returns nothing rather than a guess.
 */
export function searchPlaces({ city, query, local, limit }: PlaceQuery): PlaceHit[] {
  const cap = Math.min(Math.max(Math.trunc(limit ?? DEFAULT_LIMIT) || DEFAULT_LIMIT, 1), MAX_LIMIT);
  const tokens = placeTokens(query);
  const ranked = rankPlaces(city, tokens, local);
  if (tokens.length === 0) return ranked.slice(0, cap).map((match) => match.hit);
  // A weak match next to a strong one is noise: keep what is close to the best.
  const floor = (ranked[0]?.score ?? 0) * RELEVANCE_FLOOR;
  return ranked
    .filter((match) => match.score >= floor)
    .slice(0, cap)
    .map((match) => match.hit);
}

/** The search words in a question: no filler, singular. */
export function placeTokens(query?: string): string[] {
  return wordsOf(query ?? "")
    .filter((word) => !STOP_WORDS.has(word))
    .map(stem);
}

/**
 * Every place on the map of `city` that matches the words, best first. With
 * no words it is every place in map order. `local` limits it to one guide, by
 * name or id.
 */
export function rankPlaces(city: string, tokens: string[], local?: string): { hit: PlaceHit; score: number }[] {
  const wanted = local ? normalise(local).trim() : "";
  const onMap = INDEX.filter((entry) => entry.city === city);
  const pool = wanted
    ? onMap.filter((entry) => normalise(entry.localId) === wanted || normalise(entry.localName) === wanted)
    : onMap;
  if (tokens.length === 0) return pool.map((entry) => ({ hit: toHit(entry), score: 0 }));
  return pool
    .map((entry) => ({ hit: toHit(entry), score: score(entry, tokens) }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score);
}

/** A guide as the chat shows them: the local behind a profile page at /cities/<city>/<id>. */
export type GuideHit = {
  id: string;
  city: string;
  name: string;
  theme: string;
  area: string;
  years: number | null;
  languages: string[];
  bio: string;
  photo: string | null;
  /** Average rating, once the guide has enough reviews to show one. */
  rating: number | null;
  reviews: number;
  meetings: number;
  verified: boolean;
  /** The cheapest way to book them, as the profile page words it. */
  price: string;
  /** The places they recommend. */
  places: number;
};

type IndexedGuide = GuideHit & { fields: { weight: number; words: string[] }[] };

/** Words that only say "a guide", which every guide is. */
const GUIDE_WORDS = new Set(["guide", "guides", "guida", "local", "locals", "people", "person", "someone", "host", "hosts"]);

/** The profile pages name languages in their own tongue; visitors ask in English. */
const LANGUAGE_NAMES: Record<string, string> = {
  Italiano: "Italian",
  English: "English",
  Français: "French",
  Deutsch: "German",
  Español: "Spanish",
  Português: "Portuguese",
};

const GUIDES: IndexedGuide[] = allProfiles.map((profile) => {
  const creator = everyone.find((item) => item.id === profile.id);
  const tips = LEVELS.flatMap((level) => {
    const entry = profile.levels[level.id];
    return entry ? [entry.line, ...entry.stops.map((stop) => `${stop.name} ${stop.note}`)] : [];
  });
  return {
    id: profile.id,
    city: profile.city,
    name: profile.name,
    theme: profile.theme,
    area: profile.area,
    years: profile.years,
    languages: profile.languages,
    bio: profile.bio,
    photo: profile.photo,
    rating: hasScore(profile) ? average(profile) : null,
    reviews: reviewCount(profile),
    meetings: profile.meetings,
    verified: profile.verified,
    price: fromPrice(profile),
    places: creator?.places.length ?? 0,
    fields: [
      { weight: WEIGHT.name, words: wordsOf(profile.name) },
      { weight: WEIGHT.local, words: wordsOf(`${profile.theme} ${profile.area}`) },
      { weight: WEIGHT.body, words: wordsOf(profile.bio) },
      // The places a guide recommends say what they are into, in English.
      { weight: WEIGHT.body, words: wordsOf((creator?.places ?? []).map((place) => `${place.name} ${place.tagline ?? ""} ${place.body}`).join(" ")) },
      { weight: WEIGHT.extra, words: wordsOf(`${profile.languages.map((language) => `${language} ${LANGUAGE_NAMES[language] ?? ""}`).join(" ")} ${profile.secret ?? ""} ${tips.join(" ")}`) },
    ],
  };
});

function guideToHit(entry: IndexedGuide): GuideHit {
  const { fields, ...hit } = entry;
  void fields;
  return hit;
}

/** Best rated first, then the most experienced, then the most booked. */
function byReputation(a: GuideHit, b: GuideHit): number {
  return (b.rating ?? 0) - (a.rating ?? 0) || b.meetings - a.meetings || (b.years ?? 0) - (a.years ?? 0);
}

/**
 * The guides that match the query. "The best guides" has no keywords once the
 * filler is gone, so it returns everyone, best rated first. Keywords (a theme,
 * a neighbourhood, a language, an interest) narrow the list and rank by match.
 */
export function searchGuides({ city, query, limit }: { city: string; query?: string; limit?: number }): GuideHit[] {
  const guides = GUIDES.filter((entry) => entry.city === city);
  if (guides.length === 0) return [];
  const cap = Math.min(Math.max(Math.trunc(limit ?? guides.length) || guides.length, 1), guides.length);
  const tokens = wordsOf(query ?? "")
    .filter((word) => !STOP_WORDS.has(word) && !GUIDE_WORDS.has(word))
    .map(stem);
  if (tokens.length === 0) return guides.map(guideToHit).sort(byReputation).slice(0, cap);

  const matches = guides.map((entry) => ({ entry, score: score(entry, tokens) }))
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score || byReputation(a.entry, b.entry));
  const floor = (matches[0]?.score ?? 0) * RELEVANCE_FLOOR;
  return matches
    .filter((match) => match.score >= floor)
    .slice(0, cap)
    .map((match) => guideToHit(match.entry));
}
