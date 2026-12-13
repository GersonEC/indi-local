"use server";

import { neon } from "@neondatabase/serverless";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

/** Store one email from the landing page or an itinerary download. A repeat address is kept once. */
export async function saveLead(email: string) {
  const value = email.trim().toLowerCase();
  if (!EMAIL.test(value) || value.length > 320) return { ok: false as const };

  const sql = db();
  if (!sql) return { ok: false as const };

  await sql`
    insert into leads (email)
    values (${value})
    on conflict (email) do nothing
  `;

  return { ok: true as const, email: value };
}

function shortText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

/** Store a traveler who wants to hear when INDI opens in a city. One row per address and place. */
export async function saveCityLead(email: string, place: { id: number; name: string; where: string }) {
  const value = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL.test(value) || value.length > 320) return { ok: false as const };
  if (!place || !Number.isSafeInteger(place.id) || place.id <= 0) return { ok: false as const };
  const city = shortText(place.name, 200);
  if (!city) return { ok: false as const };
  const where = shortText(place.where, 300);

  const sql = db();
  if (!sql) return { ok: false as const };

  await sql`
    insert into city_waitlist (email, place_id, city, region)
    values (${value}, ${place.id}, ${city}, ${where})
    on conflict (email, place_id) do nothing
  `;

  return { ok: true as const, email: value };
}

/** Store a local who finished the contact step. Saving again with the same contact refreshes the profile. */
export async function saveLocal(input: { name: string; channel: string; contact: string; answers: unknown }) {
  const name = shortText(input?.name, 200);
  if (name.length < 2) return { ok: false as const };
  const channel = input?.channel === "whatsapp" ? "whatsapp" : input?.channel === "email" ? "email" : null;
  if (!channel) return { ok: false as const };
  const raw = shortText(input?.contact, 320);
  const contact = channel === "email" ? raw.toLowerCase() : raw;
  if (channel === "email" && !EMAIL.test(contact)) return { ok: false as const };
  if (channel === "whatsapp" && contact.replace(/\D/g, "").length < 8) return { ok: false as const };
  const answers = JSON.stringify(input?.answers ?? {});
  if (answers.length > 20_000) return { ok: false as const };

  const sql = db();
  if (!sql) return { ok: false as const };

  await sql`
    insert into locals (name, channel, contact, answers)
    values (${name}, ${channel}, ${contact}, ${answers}::jsonb)
    on conflict (channel, contact) do update
      set name = excluded.name, answers = excluded.answers, updated_at = now()
  `;

  return { ok: true as const };
}
