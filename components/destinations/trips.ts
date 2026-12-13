import { cities } from "@/components/cities/cities";
import { destinations, type Region } from "./catalog";

/**
 * Every place a traveler can pick in onboarding: the Italian cities and the
 * destinations further away. The id is the URL slug under /cities.
 */
export type Trip = {
  id: string;
  name: string;
  region: Region;
  /** Open on INDI: a traveler can pick it and go on. */
  live: boolean;
  kind: "city" | "destination";
};

export const trips: Trip[] = [
  ...cities.map((city): Trip => ({ id: city.slug, name: city.name, region: "italia", live: city.live, kind: "city" })),
  ...destinations.map((d): Trip => ({ id: d.id, name: d.name, region: d.region, live: true, kind: "destination" })),
];

export function tripById(id: string | undefined | null): Trip | null {
  if (!id) return null;
  return trips.find((trip) => trip.id === id) ?? null;
}
