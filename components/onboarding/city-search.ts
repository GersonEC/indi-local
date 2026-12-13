"use client";

import { useEffect, useMemo, useState } from "react";
import { cities } from "@/components/cities/cities";

export type Place = {
  /** GeoNames id. */
  id: number;
  name: string;
  /** Region and country, e.g. "Lombardia, Italia". */
  where: string;
  population: number;
  /** Set when the place is one of INDI's cities. */
  slug?: string;
  live: boolean;
  soon: boolean;
};

const KNOWN: Place[] = cities.map((city) => ({
  id: city.geoname,
  name: city.name,
  where: `${city.region}, Italia`,
  population: 0,
  slug: city.slug,
  live: city.live,
  soon: !city.live,
}));

const KNOWN_BY_ID = new Map(KNOWN.map((place) => [place.id, place]));

export const OPEN_PLACES = KNOWN.filter((place) => place.live);
export const SOON_PLACES = KNOWN.filter((place) => place.soon);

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
      const signature = `${place.name}|${place.where}`;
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
    return KNOWN.filter((place) => fold(place.name).startsWith(folded));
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
