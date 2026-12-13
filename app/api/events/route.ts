import { saveEvent } from "@/lib/events";

export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > 8_000) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const saved = await saveEvent(body).catch((error) => {
    console.error("events: could not save", error);
    return false;
  });
  return new Response(null, { status: saved ? 204 : 400 });
}
