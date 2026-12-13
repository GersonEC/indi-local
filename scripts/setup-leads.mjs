import fs from "node:fs";
import { neon } from "@neondatabase/serverless";

const text = fs.readFileSync(new URL("../.env.neon.local", import.meta.url), "utf8");
const line = text.split("\n").find((entry) => entry.startsWith("DATABASE_URL="));
if (!line) throw new Error("DATABASE_URL missing");

let url = line.slice("DATABASE_URL=".length).trim();
if (
  (url.startsWith('"') && url.endsWith('"')) ||
  (url.startsWith("'") && url.endsWith("'"))
) {
  url = url.slice(1, -1);
}

const localPath = new URL("../.env.local", import.meta.url);
const local = fs.existsSync(localPath) ? fs.readFileSync(localPath, "utf8") : "";
if (!local.split("\n").some((entry) => entry.startsWith("DATABASE_URL="))) {
  fs.appendFileSync(localPath, `${local.endsWith("\n") || local.length === 0 ? "" : "\n"}${line}\n`);
}
fs.writeFileSync(new URL("../.env.jade", import.meta.url), `${line}\n`);

const sql = neon(url);
await sql`
  create table if not exists leads (
    id bigint generated always as identity primary key,
    email text not null,
    created_at timestamptz not null default now(),
    constraint leads_email_unique unique (email)
  )
`;
await sql`
  create table if not exists city_waitlist (
    id bigint generated always as identity primary key,
    email text not null,
    place_id bigint not null,
    city text not null,
    region text not null default '',
    created_at timestamptz not null default now(),
    constraint city_waitlist_email_place_unique unique (email, place_id)
  )
`;
await sql`
  create table if not exists locals (
    id bigint generated always as identity primary key,
    name text not null,
    channel text not null check (channel in ('email', 'whatsapp')),
    contact text not null,
    answers jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint locals_channel_contact_unique unique (channel, contact)
  )
`;
await sql`insert into leads (email) values ('probe@example.com') on conflict (email) do nothing`;
const rows = await sql`select count(*)::int as n from leads where email = 'probe@example.com'`;
await sql`delete from leads where email = 'probe@example.com'`;
const left = await sql`select count(*)::int as n from leads where email = 'probe@example.com'`;
console.log(`probe_inserted=${rows[0].n} probe_remaining=${left[0].n}`);
