import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { tripById } from "@/components/destinations/trips";
import type { TrackedEvent } from "./track";

const EVENTS: TrackedEvent[] = [
  "destination_chosen",
  "questionnaire_completed",
  "itinerary_viewed",
  "itinerary_download_clicked",
  "itinerary_pay_clicked",
  "meeting_clicked",
  "meeting_pay_clicked",
];

type Sql = NeonQueryFunction<false, false>;

function db(): Sql | null {
  const url = process.env.DATABASE_URL;
  return url ? neon(url) : null;
}

let ready: Promise<void> | null = null;

/** Creates the table the first time this server instance needs it. */
function ensureTable(sql: Sql): Promise<void> {
  ready ??= (async () => {
    await sql`
      create table if not exists events (
        id bigint generated always as identity primary key,
        uid text not null,
        event text not null,
        destination_id text not null,
        region text not null,
        props jsonb not null default '{}'::jsonb,
        created_at timestamptz not null default now()
      )
    `;
    await sql`create index if not exists events_destination_event_idx on events (destination_id, event)`;
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}

function cleanProps(value: unknown): Record<string, string | number | boolean> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string | number | boolean> = {};
  for (const [key, raw] of Object.entries(value).slice(0, 20)) {
    if (!/^[a-zA-Z_]{1,40}$/.test(key)) continue;
    if (typeof raw === "string") out[key] = raw.slice(0, 300);
    else if (typeof raw === "number" && Number.isFinite(raw)) out[key] = raw;
    else if (typeof raw === "boolean") out[key] = raw;
  }
  return out;
}

/** Stores one event. The region always comes from the destination, never from the browser. */
export async function saveEvent(input: unknown): Promise<boolean> {
  if (!input || typeof input !== "object") return false;
  const { uid, event, destinationId, props } = input as Record<string, unknown>;
  if (typeof uid !== "string" || uid.length < 1 || uid.length > 64) return false;
  if (typeof event !== "string" || !EVENTS.includes(event as TrackedEvent)) return false;
  const trip = typeof destinationId === "string" ? tripById(destinationId) : null;
  if (!trip) return false;

  const sql = db();
  if (!sql) return false;
  await ensureTable(sql);
  await sql`
    insert into events (uid, event, destination_id, region, props)
    values (${uid}, ${event}, ${trip.id}, ${trip.region}, ${JSON.stringify(cleanProps(props))}::jsonb)
  `;
  return true;
}

export type EventStats = {
  key: string;
  /** People who picked it in the questionnaire. */
  chose: number;
  questionnaires: number;
  itineraryViews: number;
  downloads: number;
  pays: number;
  meetings: number;
  meetingPays: number;
};

type Row = Record<string, string | number>;

function statsOf(row: Row): EventStats {
  const n = (key: string) => Number(row[key] ?? 0);
  return {
    key: String(row.key),
    chose: n("chose"),
    questionnaires: n("questionnaires"),
    itineraryViews: n("itinerary_views"),
    downloads: n("downloads"),
    pays: n("pays"),
    meetings: n("meetings"),
    meetingPays: n("meeting_pays"),
  };
}

/** Distinct people per step, per destination and per region. Null when there is no database. */
export async function eventStats(): Promise<{ byDestination: EventStats[]; byRegion: EventStats[] } | null> {
  const sql = db();
  if (!sql) return null;
  await ensureTable(sql);
  const [byDestination, byRegion] = await Promise.all([
    sql`
      select destination_id as key,
        count(distinct uid) filter (where event in ('destination_chosen', 'questionnaire_completed')) as chose,
        count(distinct uid) filter (where event = 'questionnaire_completed') as questionnaires,
        count(distinct uid) filter (where event = 'itinerary_viewed') as itinerary_views,
        count(distinct uid) filter (where event = 'itinerary_download_clicked') as downloads,
        count(distinct uid) filter (where event = 'itinerary_pay_clicked') as pays,
        count(distinct uid) filter (where event = 'meeting_clicked') as meetings,
        count(distinct uid) filter (where event = 'meeting_pay_clicked') as meeting_pays
      from events group by destination_id
    `,
    sql`
      select region as key,
        count(distinct uid) filter (where event in ('destination_chosen', 'questionnaire_completed')) as chose,
        count(distinct uid) filter (where event = 'questionnaire_completed') as questionnaires,
        count(distinct uid) filter (where event = 'itinerary_viewed') as itinerary_views,
        count(distinct uid) filter (where event = 'itinerary_download_clicked') as downloads,
        count(distinct uid) filter (where event = 'itinerary_pay_clicked') as pays,
        count(distinct uid) filter (where event = 'meeting_clicked') as meetings,
        count(distinct uid) filter (where event = 'meeting_pay_clicked') as meeting_pays
      from events group by region
    `,
  ]);
  return { byDestination: (byDestination as Row[]).map(statsOf), byRegion: (byRegion as Row[]).map(statsOf) };
}

export type OrderRequest = {
  at: Date;
  event: "itinerary_pay_clicked" | "meeting_pay_clicked";
  destinationId: string;
  props: Record<string, string | number | boolean>;
};

/** The latest "Paga" and "Conferma e paga" clicks, with the email left at checkout. */
export async function recentOrders(limit = 50): Promise<OrderRequest[] | null> {
  const sql = db();
  if (!sql) return null;
  await ensureTable(sql);
  const rows = (await sql`
    select created_at, event, destination_id, props from events
    where event in ('itinerary_pay_clicked', 'meeting_pay_clicked')
    order by created_at desc limit ${limit}
  `) as { created_at: string; event: OrderRequest["event"]; destination_id: string; props: OrderRequest["props"] }[];
  return rows.map((row) => ({ at: new Date(row.created_at), event: row.event, destinationId: row.destination_id, props: row.props ?? {} }));
}
