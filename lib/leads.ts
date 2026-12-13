"use server";

import { neon } from "@neondatabase/serverless";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

/** Store one landing-page signup. A repeat address is kept once. */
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
