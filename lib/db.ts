import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { initialAnswers, type Answers, type SavedProfile } from "@/components/onboarding/copy";

const globalForDb = globalThis as unknown as { indiDb?: DatabaseSync };

function getDb() {
  if (!globalForDb.indiDb) {
    const dir = join(process.cwd(), "data");
    mkdirSync(dir, { recursive: true });
    const db = new DatabaseSync(join(dir, "indi.sqlite"));
    db.exec(`
      CREATE TABLE IF NOT EXISTS profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        answers TEXT NOT NULL,
        step_index INTEGER NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);
    globalForDb.indiDb = db;
  }
  return globalForDb.indiDb;
}

function asStringList(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item): item is string => typeof item === "string");
}

export function normalizeAnswers(value: unknown): Answers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Partial<Answers>;
  return {
    ...initialAnswers,
    ...raw,
    cities: asStringList(raw.cities, []),
    interests: asStringList(raw.interests, []) as Answers["interests"],
    offers: asStringList(raw.offers, []) as Answers["offers"],
    languages: asStringList(raw.languages, initialAnswers.languages),
    availability: asStringList(raw.availability, []) as Answers["availability"],
    groupSize: typeof raw.groupSize === "number" ? raw.groupSize : initialAnswers.groupSize,
    email: typeof raw.email === "string" ? raw.email : "",
    emailSent: raw.emailSent === true,
    cityOther: typeof raw.cityOther === "string" ? raw.cityOther : "",
    city: typeof raw.city === "string" ? raw.city : "",
    from: typeof raw.from === "string" ? raw.from : "",
    to: typeof raw.to === "string" ? raw.to : "",
    area: typeof raw.area === "string" ? raw.area : "",
    secret: typeof raw.secret === "string" ? raw.secret : "",
    socialUrl: typeof raw.socialUrl === "string" ? raw.socialUrl : "",
    videoName: typeof raw.videoName === "string" ? raw.videoName : "",
    name: typeof raw.name === "string" ? raw.name : "",
    contact: typeof raw.contact === "string" ? raw.contact : "",
    channel: raw.channel === "whatsapp" ? "whatsapp" : "email",
    consent: raw.consent === true,
    undecided: raw.undecided === true,
  };
}

export function readProfile(): SavedProfile | null {
  const row = getDb().prepare("SELECT answers, step_index FROM profile WHERE id = 1").get();
  if (!row || typeof row.answers !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.answers);
  } catch {
    return null;
  }
  const answers = normalizeAnswers(parsed);
  if (!answers) return null;
  const index = typeof row.step_index === "number" && row.step_index >= 0 ? row.step_index : 0;
  return { answers, index };
}

export function writeProfile(profile: SavedProfile) {
  const answers = normalizeAnswers(profile.answers);
  if (!answers) return;
  const index = Number.isInteger(profile.index) && profile.index >= 0 ? profile.index : 0;
  getDb()
    .prepare(
      `INSERT INTO profile (id, answers, step_index, updated_at)
       VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         answers = excluded.answers,
         step_index = excluded.step_index,
         updated_at = excluded.updated_at`,
    )
    .run(JSON.stringify(answers), index, new Date().toISOString());
}

export function clearProfile() {
  getDb().prepare("DELETE FROM profile WHERE id = 1").run();
}
