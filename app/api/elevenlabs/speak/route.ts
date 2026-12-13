import { ElevenLabsError } from "@elevenlabs/elevenlabs-js";
import { speakText } from "@/lib/elevenlabs-server";

/** A reply is a few sentences; this keeps one request from reading out a book. */
const MAX_CHARACTERS = 2000;

export async function POST(request: Request) {
  // Only the app's own pages may ask for speech.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const text = typeof body === "object" && body !== null && "text" in body ? body.text : undefined;
  if (typeof text !== "string" || !text.trim() || text.length > MAX_CHARACTERS) {
    return Response.json({ error: 'Expected a JSON body like {"text":"..."}.' }, { status: 400 });
  }

  try {
    const audio = await speakText(text.trim());
    return new Response(audio, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch (error) {
    const reason =
      error instanceof ElevenLabsError
        ? `${error.statusCode} ${error.message}`
        : error instanceof Error
          ? error.message
          : String(error);
    console.error("ElevenLabs could not read a reply aloud:", reason);
    return Response.json({ error: "The reply could not be read aloud." }, { status: 502 });
  }
}
