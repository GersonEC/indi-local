import { NEW_DESTINATIONS, type Category, type Destination, type Poi } from "./destinations";
import { LOCALS, POI_VIDEOS, type LocalProfile, type LocalType } from "./locals";

export type { Category, Destination, Poi, LocalProfile };

export type Region = Destination["region"];

export const REGION_LABEL: Record<Region, string> = {
  italia: "Italia",
  europa: "Europa",
  extra_europa: "Extra Europa",
};

export const REGION_ORDER: Region[] = ["italia", "europa", "extra_europa"];

export const TYPE_LABEL: Record<LocalType, string> = {
  guida_certificata: "Guida certificata",
  guida_esperta: "Guida esperta",
  agenzia: "Agenzia",
  local: "Local",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  cultura: "Cultura",
  cibo: "Cibo",
  natura: "Natura",
  vita_notturna: "Vita notturna",
  posti_nascosti: "Posti nascosti",
  fotografia: "Fotografia",
};

type Look = { tint: string; ink: string; cover: string };

const LOOKS: Record<string, Look> = {
  giappone: { tint: "oklch(0.84 0.09 352)", ink: "oklch(0.33 0.11 355)", cover: "jp-fushimi" },
  corea: { tint: "oklch(0.8 0.08 250)", ink: "oklch(0.3 0.08 255)", cover: "kr-gyeongbok" },
  vietnam: { tint: "oklch(0.87 0.15 122)", ink: "oklch(0.3 0.07 125)", cover: "vn-halong" },
  peru: { tint: "oklch(0.8 0.12 60)", ink: "oklch(0.3 0.07 50)", cover: "pe-machupicchu" },
};

const FALLBACK_LOOK: Look = { tint: "oklch(0.86 0.03 77)", ink: "oklch(0.3 0.03 77)", cover: "" };

export const destinations: Destination[] = NEW_DESTINATIONS;

export function destinationById(id: string | undefined | null): Destination | null {
  if (!id) return null;
  return destinations.find((d) => d.id === id) ?? null;
}

export function lookOf(destination: Destination): Look {
  return LOOKS[destination.id] ?? FALLBACK_LOOK;
}

export function coverOf(destination: Destination): string | null {
  const id = lookOf(destination).cover;
  return id ? posterOf(id) : null;
}

export function localsOf(destinationId: string): LocalProfile[] {
  return LOCALS.filter((local) => local.destinationId === destinationId);
}

export function localById(id: string): LocalProfile | null {
  return LOCALS.find((local) => local.id === id) ?? null;
}

export function poiById(destination: Destination, id: string): Poi | null {
  return destination.pois.find((poi) => poi.id === id) ?? null;
}

/** The local who recommends this point, if any. */
export function localForPoi(poiId: string): LocalProfile | null {
  return LOCALS.find((local) => local.poiIds.includes(poiId)) ?? null;
}

export function poisOfLocal(destination: Destination, local: LocalProfile): Poi[] {
  return local.poiIds.flatMap((id) => {
    const poi = poiById(destination, id);
    return poi ? [poi] : [];
  });
}

export function avatarOf(local: LocalProfile): string {
  return `/${local.avatar.replace(/^\//, "")}`;
}

export function videoOf(poiId: string): string | null {
  return POI_VIDEOS[poiId] ? `/destinations/videos/${poiId}.mp4` : null;
}

/** True when the clip shows the area around the point, not the point itself. */
export function videoIsApprox(poiId: string): boolean {
  return POI_VIDEOS[poiId]?.approx ?? false;
}

export function posterOf(poiId: string): string {
  return `/destinations/posters/${poiId}.jpg`;
}

/** Leaflet takes [lat, lng]; the data is [lng, lat]. */
export function latLng(coords: [number, number]): [number, number] {
  return [coords[1], coords[0]];
}

export function formatEuro(amount: number): string {
  return `${new Intl.NumberFormat("it-IT", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 }).format(amount)}\u00a0€`;
}

export function priceLabel(local: LocalProfile): string {
  return `${formatEuro(local.meetPrice.amount)} ${local.meetPrice.unit === "persona" ? "a persona" : "per il gruppo"}`;
}

/** 1.5 → "1 h 30", 0.5 → "30 min". */
export function hoursLabel(hours: number): string {
  const minutes = Math.round(hours * 60);
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${String(rest).padStart(2, "0")}` : `${minutes / 60} h`;
}

export function languageList(languages: string[]): string {
  if (languages.length < 2) return languages.join("");
  return `${languages.slice(0, -1).join(", ")} e ${languages[languages.length - 1]}`;
}

export function profileHref(local: LocalProfile): string {
  return `/cities/${local.destinationId}/${local.id}`;
}

export function meetingHref(local: LocalProfile): string {
  return `${profileHref(local)}/incontro`;
}

export function itineraryHref(destination: Destination): string {
  return `/cities/${destination.id}/itinerario`;
}

export function checkoutHref(destination: Destination): string {
  return `${itineraryHref(destination)}/checkout`;
}

export const ITINERARY_PRICE = 9.9;

/** A destination drawn as a ticket on the list of places. */
export function ticketOf(destination: Destination) {
  const look = lookOf(destination);
  return {
    slug: destination.id,
    name: destination.name,
    kicker: `${localsOf(destination.id).length} locals · ${destination.pois.length} posti`,
    line: destination.cities,
    photo: coverOf(destination),
    tint: look.tint,
    ink: look.ink,
    live: true,
    geoname: 0,
    region: REGION_LABEL[destination.region],
    badge: destination.badge,
  };
}
