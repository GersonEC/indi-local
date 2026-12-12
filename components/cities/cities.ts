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
  },
];

export function liveCity(slug: string): City | null {
  return cities.find((c) => c.slug === slug && c.live) ?? null;
}
