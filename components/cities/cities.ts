import { creators } from "@/components/milano/milano";

export type City = {
  slug: string;
  name: string;
  /** Small caps line above the name. */
  kicker: string;
  /** Joined with a middle dot under the name. */
  line: string[];
  photo: string | null;
  /** CSS object-position, so the landmark survives the crop. */
  focus?: string;
  tint: string;
  ink: string;
  live: boolean;
  /** GeoNames id, the key world search results are matched on. */
  geoname: number;
  region: string;
  /** Replaces "Aperta ora" / "In arrivo" on the ticket. */
  badge?: string;
};

export const cities: City[] = [
  {
    slug: "milano",
    name: "Milano",
    kicker: `${creators.length} locals · ${creators.reduce((n, c) => n + c.places.length, 0)} posti`,
    line: creators.map((c) => c.name),
    photo: "/cities/milano.jpg",
    focus: "100% 50%",
    tint: "oklch(0.87 0.16 92)",
    ink: "oklch(0.36 0.14 358)",
    live: true,
    geoname: 3173435,
    region: "Lombardia",
  },
  {
    slug: "roma",
    name: "Roma",
    kicker: "Lazio",
    line: ["Trastevere", "Pigneto", "Monti", "Testaccio", "San Lorenzo"],
    photo: "/cities/roma.jpg",
    focus: "55% 50%",
    tint: "oklch(0.74 0.15 38)",
    ink: "oklch(0.27 0.07 38)",
    live: false,
    geoname: 3169070,
    region: "Lazio",
  },
  {
    slug: "napoli",
    name: "Napoli",
    kicker: "Campania",
    line: ["Quartieri Spagnoli", "Sanità", "Chiaia", "Vomero"],
    photo: "/cities/napoli.avif",
    focus: "40% 50%",
    tint: "oklch(0.74 0.1 200)",
    ink: "oklch(0.26 0.05 205)",
    live: false,
    geoname: 3172394,
    region: "Campania",
  },
  {
    slug: "firenze",
    name: "Firenze",
    kicker: "Toscana",
    line: ["Oltrarno", "Santo Spirito", "Sant’Ambrogio", "San Frediano"],
    photo: "/cities/firenze.webp",
    focus: "43% 50%",
    tint: "oklch(0.87 0.15 122)",
    ink: "oklch(0.3 0.07 125)",
    live: false,
    geoname: 3176959,
    region: "Toscana",
  },
  {
    slug: "bologna",
    name: "Bologna",
    kicker: "Emilia-Romagna",
    line: ["Bolognina", "Pratello", "Santo Stefano", "Quadrilatero"],
    photo: "/cities/bologna.avif",
    focus: "60% 50%",
    tint: "oklch(0.84 0.09 352)",
    ink: "oklch(0.33 0.11 355)",
    live: false,
    geoname: 3181928,
    region: "Emilia-Romagna",
  },
  {
    slug: "torino",
    name: "Torino",
    kicker: "Piemonte",
    line: ["San Salvario", "Vanchiglia", "Borgo Po", "Quadrilatero Romano"],
    photo: "/cities/torino.jpg",
    focus: "28% 50%",
    tint: "oklch(0.82 0.08 290)",
    ink: "oklch(0.3 0.09 290)",
    live: false,
    geoname: 3165524,
    region: "Piemonte",
  },
  {
    slug: "palermo",
    name: "Palermo",
    kicker: "Sicilia",
    line: ["Kalsa", "Ballarò", "Vucciria", "Mondello"],
    photo: "/cities/palermo.webp",
    focus: "55% 50%",
    tint: "oklch(0.8 0.12 60)",
    ink: "oklch(0.3 0.07 50)",
    live: false,
    geoname: 2523920,
    region: "Sicilia",
  },
];

export function liveCity(slug: string): City | null {
  return cities.find((c) => c.slug === slug && c.live) ?? null;
}
