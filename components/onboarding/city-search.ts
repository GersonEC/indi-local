"use client";

import { useEffect, useMemo, useState } from "react";
import { cities } from "@/components/cities/cities";
import { destinations, type Region } from "@/components/destinations/catalog";

export type Place = {
  /** GeoNames id for cities; INDI's destinations further away have negative ids. */
  id: number;
  name: string;
  /** Region and country, e.g. "Lombardia, Italia". */
  where: string;
  population: number;
  /** Set when the place is one of INDI's cities or destinations. */
  slug?: string;
  live: boolean;
  soon: boolean;
  region?: Region;
  /** Cities inside a destination: typing "Kyoto" finds Giappone. */
  aliases?: string[];
};

/** Short enough for one line in the list: "Tokyo, Hakone, Kyoto e altre 3". */
function citiesLine(names: string[]) {
  const shown = names.slice(0, 3).join(", ");
  const rest = names.length - 3;
  return rest > 0 ? `${shown} e ${rest === 1 ? "un’altra" : `altre ${rest}`}` : shown;
}

const KNOWN: Place[] = [
  ...cities.map((city): Place => ({
    id: city.geoname,
    name: city.name,
    where: `${city.region}, Italia`,
    population: 0,
    slug: city.slug,
    live: city.live,
    soon: !city.live,
    region: "italia",
  })),
  ...destinations.map((destination, i): Place => ({
    id: -(i + 1),
    name: destination.name,
    where: citiesLine(destination.cities),
    population: 0,
    slug: destination.id,
    live: true,
    soon: false,
    region: destination.region,
    aliases: destination.cities,
  })),
];

const KNOWN_BY_ID = new Map(KNOWN.map((place) => [place.id, place]));

const KNOWN_BY_COUNTRY = new Map(KNOWN.filter((place) => place.id < 0).map((place) => [fold(place.name), place]));

/** The places INDI lists before anything is typed: open ones first, then the ones coming soon. */
export const PLACE_GROUPS = [
  { label: "Aperte ora", items: KNOWN.filter((place) => place.live) },
  { label: "In arrivo", items: KNOWN.filter((place) => !place.live) },
].filter((group) => group.items.length);

export function placeForSlug(slug?: string) {
  if (!slug) return null;
  return KNOWN.find((place) => place.slug === slug) ?? null;
}

function fold(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

type Raw = {
  id: number;
  name: string;
  feature_code?: string;
  admin1?: string;
  country?: string;
  population?: number;
};

const cache = new Map<string, Place[]>();

async function lookup(query: string, signal: AbortSignal): Promise<Place[]> {
  const key = fold(query);
  const hit = cache.get(key);
  if (hit) return hit;
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "20");
  url.searchParams.set("language", "it");
  url.searchParams.set("format", "json");
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(String(res.status));
  const data: { results?: Raw[] } = await res.json();
  const seen = new Set<string>();
  const places = (data.results ?? [])
    // Populated places only: countries and regions share names with cities.
    .filter((raw) => raw.feature_code?.startsWith("PPL"))
    .map((raw): Place => {
      const known = KNOWN_BY_ID.get(raw.id);
      if (known) return known;
      // A town inside one of INDI's destinations leads to the destination.
      const country = raw.country ? KNOWN_BY_COUNTRY.get(fold(raw.country)) : undefined;
      if (country) return { ...country, where: `${raw.name} è in ${country.name}` };
      return {
        id: raw.id,
        name: raw.name,
        where: [raw.admin1 && raw.admin1 !== raw.name ? raw.admin1 : null, raw.country].filter(Boolean).join(", "),
        population: raw.population ?? 0,
        live: false,
        soon: false,
      };
    })
    .filter((place) => {
      const signature = place.id < 0 ? String(place.id) : `${place.name}|${place.where}`;
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    })
    .sort((a, b) => Number(b.live) - Number(a.live) || b.population - a.population);
  cache.set(key, places);
  return places;
}

export type SearchStatus = "idle" | "loading" | "done" | "error";

/** INDI's cities match locally from the first letters; the world is searched from two. */
export function useCitySearch(query: string) {
  const q = query.trim();
  const [result, setResult] = useState<{ q: string; places: Place[]; error: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      lookup(q, controller.signal)
        .then((places) => setResult({ q, places, error: false }))
        .catch(() => {
          if (!controller.signal.aborted) setResult({ q, places: [], error: true });
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, attempt]);

  const local = useMemo(() => {
    const folded = fold(q);
    if (!folded) return [];
    return KNOWN.flatMap((place) => {
      if (fold(place.name).startsWith(folded)) return [place];
      const alias = place.aliases?.find((name) => fold(name).startsWith(folded));
      return alias ? [{ ...place, where: `${alias} è in ${place.name}` }] : [];
    });
  }, [q]);

  const fresh = result?.q === q ? result : null;
  const status: SearchStatus = q.length < 2 ? "idle" : !fresh ? "loading" : fresh.error ? "error" : "done";
  const localIds = new Set(local.map((place) => place.id));
  const world = (fresh?.places ?? []).filter((place) => !localIds.has(place.id));

  return {
    status,
    results: [...local, ...world],
    retry: () => setAttempt((n) => n + 1),
  };
}
