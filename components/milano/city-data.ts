import {
  CATEGORY_LABEL,
  destinations,
  localsOf,
  lookOf,
  posterOf,
  videoIsApprox,
  videoOf,
  type Category,
  type Destination,
  type LocalProfile,
  type Poi,
} from "@/components/destinations/catalog";
import { creators as milanoCreators, type Creator, type Place, type Video } from "./milano";

/**
 * Every map under /cities/<slug> is drawn from the same data: locals, each
 * with their places and the videos they shot there. Milano has its own; the
 * destinations are turned into the same shape here.
 */
export type CityData = {
  slug: string;
  name: string;
  /** Everyone with places on the map: the locals, then INDI's own picks when there are any. */
  creators: Creator[];
  /** [lat, lng] and zoom for a map with nothing to frame yet. */
  center: [number, number];
  zoom: number;
  /** The area a trip stays in when it can. Without one, the whole map counts. */
  core: { lat: number; lng: number; dLat: number; dLng: number } | null;
  /** The ElevenLabs agent's prompt only knows Milano's guides and places. */
  chat: boolean;
};

const MILANO: CityData = {
  slug: "milano",
  name: "Milano",
  creators: milanoCreators,
  center: [45.4642, 9.19],
  zoom: 13,
  core: { lat: 45.4642, lng: 9.19, dLat: 0.08, dLng: 0.12 },
  chat: true,
};

const PALETTE = [
  { hue: 30, tint: "oklch(0.74 0.15 38)", ink: "oklch(0.27 0.07 38)" },
  { hue: 150, tint: "oklch(0.87 0.15 122)", ink: "oklch(0.3 0.07 125)" },
  { hue: 250, tint: "oklch(0.74 0.1 200)", ink: "oklch(0.26 0.05 205)" },
  { hue: 75, tint: "oklch(0.85 0.14 85)", ink: "oklch(0.3 0.06 70)" },
  { hue: 340, tint: "oklch(0.84 0.09 352)", ink: "oklch(0.33 0.11 355)" },
];

function placeOf(poi: Poi): Place {
  return {
    id: poi.id,
    name: poi.name,
    tagline: poi.city,
    body: poi.description,
    lat: poi.coords[1],
    lng: poi.coords[0],
    when: poi.bestTime ?? null,
    kinds: poi.categories,
  };
}

function videosOf(places: Place[]): Video[] {
  return places.flatMap((place) => {
    const src = videoOf(place.id);
    return src ? [{ id: place.id, src, poster: posterOf(place.id), place, approx: videoIsApprox(place.id) }] : [];
  });
}

/** "Cibo e vita notturna", from what the local is into. */
export function themeOf(local: LocalProfile): string {
  const labels = local.interests.map((value) => CATEGORY_LABEL[value as Category] ?? value);
  const words = labels.map((label, i) => (i ? label.toLowerCase() : label));
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} e ${words[words.length - 1]}`;
}

function cityOfDestination(destination: Destination): CityData {
  const look = lookOf(destination);
  const byId = new Map(destination.pois.map((poi) => [poi.id, poi]));
  const locals = localsOf(destination.id).map((local, i): Creator => {
    const places = local.poiIds.flatMap((id) => {
      const poi = byId.get(id);
      return poi ? [placeOf(poi)] : [];
    });
    return {
      id: local.id,
      name: local.name,
      theme: themeOf(local),
      places,
      city: destination.id,
      photo: null,
      ...PALETTE[i % PALETTE.length],
      videos: videosOf(places),
    };
  });
  const claimed = new Set(locals.flatMap((local) => local.places.map((place) => place.id)));
  const picks = destination.pois.filter((poi) => !claimed.has(poi.id)).map(placeOf);
  const indi: Creator[] = picks.length
    ? [
        {
          id: `${destination.id}-indi`,
          name: "INDI",
          theme: "Da non perdere",
          places: picks,
          city: destination.id,
          curated: true,
          photo: null,
          hue: 60,
          tint: look.tint,
          ink: look.ink,
          videos: videosOf(picks),
        },
      ]
    : [];
  return {
    slug: destination.id,
    name: destination.name,
    creators: [...locals, ...indi],
    center: [destination.map.center[1], destination.map.center[0]],
    // MapLibre's zoom counts 512px tiles, Leaflet's 256px ones.
    zoom: destination.map.zoom + 1,
    core: null,
    chat: false,
  };
}

export const CITIES: CityData[] = [MILANO, ...destinations.map(cityOfDestination)];

export function cityData(slug: string | null | undefined): CityData | null {
  return CITIES.find((city) => city.slug === slug) ?? null;
}

/** Everyone on every map. Local and place ids are unique across them. */
export const everyone: Creator[] = CITIES.flatMap((city) => city.creators);

/** The locals with a sticker and a profile: everyone but INDI's own picks. */
export function localsIn(city: CityData): Creator[] {
  return city.creators.filter((creator) => !creator.curated);
}

export function cityHref(slug: string): string {
  return `/cities/${slug}`;
}

export function profileHref(local: Creator): string {
  return `/cities/${local.city}/${local.id}`;
}

export function itineraryHref(slug: string): string {
  return `/cities/${slug}/itinerario`;
}
