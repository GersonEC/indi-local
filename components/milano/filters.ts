import { INTEREST_INFO } from "./preferences";
import { everyone } from "./city-data";

/**
 * The ways to filter the places on the map. They are the interests from
 * onboarding, plus coffee and work, so what a visitor picked in their passport
 * is what they can filter by. The places have no category of their own, so a
 * place belongs to a category when its name or description uses one of the
 * category's words, the same words the assistant searches with.
 */
export type CategoryId = keyof typeof LABELS;

const LABELS = {
  food: "Cibo e vino",
  nightlife: "Vita notturna",
  art: "Arte e storia",
  nature: "Natura",
  lake: "Lago e barche",
  villages: "Borghi nascosti",
  crafts: "Artigianato",
  photo: "Foto e panorami",
  coffee: "Caffè e lavoro",
} as const;

const WORDS: Record<CategoryId, string> = {
  ...(Object.fromEntries(Object.entries(INTEREST_INFO).map(([id, info]) => [id, info.keywords])) as Record<
    Exclude<CategoryId, "coffee">,
    string
  >),
  coffee: "coffee cafe café work cowork coworking espresso",
};

export const CATEGORIES = (Object.keys(LABELS) as CategoryId[]).map((id) => ({ id, label: LABELS[id] }));

/** Lowercase words without accents or a plural ending, so "bars" finds "bar". */
function wordsOf(text: string): Set<string> {
  return new Set(
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean)
      .map((word) => word.replace(/(ing|es|s)$/, "")),
  );
}

const CATEGORY_WORDS = new Map(CATEGORIES.map(({ id }) => [id, [...wordsOf(WORDS[id])]]));

/** The destinations tag their places; their tags map onto these categories. */
const OF_KIND: Record<string, CategoryId> = {
  cibo: "food",
  vita_notturna: "nightlife",
  cultura: "art",
  natura: "nature",
  posti_nascosti: "villages",
  fotografia: "photo",
};

/** The categories each place falls under, by place id. */
const OF_PLACE = new Map<string, Set<CategoryId>>(
  everyone.flatMap((local) =>
    local.places.map((place): [string, Set<CategoryId>] => {
      if (place.kinds) return [place.id, new Set(place.kinds.flatMap((kind) => (OF_KIND[kind] ? [OF_KIND[kind]] : [])))];
      const words = wordsOf(`${place.name} ${place.tagline ?? ""} ${place.body}`);
      const found = CATEGORIES.filter(({ id }) => CATEGORY_WORDS.get(id)!.some((word) => words.has(word)));
      return [place.id, new Set(found.map(({ id }) => id))];
    }),
  ),
);

/** True when the place is in at least one of the chosen categories, or none are chosen. */
export function inCategories(placeId: string, chosen: readonly CategoryId[]): boolean {
  if (chosen.length === 0) return true;
  const of = OF_PLACE.get(placeId);
  return chosen.some((id) => of?.has(id));
}

/** The categories a place falls under. */
export function categoriesOf(placeId: string): CategoryId[] {
  return [...(OF_PLACE.get(placeId) ?? [])];
}

/** How many of these places each category has, so a chip can say what it would show. */
export function countByCategory(placeIds: readonly string[]): Record<CategoryId, number> {
  const counts = Object.fromEntries(CATEGORIES.map(({ id }) => [id, 0])) as Record<CategoryId, number>;
  for (const placeId of placeIds) for (const id of OF_PLACE.get(placeId) ?? []) counts[id] += 1;
  return counts;
}
