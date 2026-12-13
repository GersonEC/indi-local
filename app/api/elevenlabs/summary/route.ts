import { ElevenLabsError } from "@elevenlabs/elevenlabs-js";
import { getCallSummary } from "@/lib/elevenlabs-server";

/** The id ElevenLabs gives a conversation: letters, digits, dashes and underscores. */
const CONVERSATION_ID = /^[A-Za-z0-9_-]{8,100}$/;

export async function POST(request: Request) {
  // Only the app's own pages may ask for a summary.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const id =
    typeof body === "object" && body !== null && "conversationId" in body ? body.conversationId : undefined;
  if (typeof id !== "string" || !CONVERSATION_ID.test(id)) {
    return Response.json({ error: 'Expected a JSON body like {"conversationId":"..."}.' }, { status: 400 });
  }

  try {
    const summary = await getCallSummary(id);
    return Response.json({ summary }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const reason =
      error instanceof ElevenLabsError
        ? `${error.statusCode} ${error.message}`
        : error instanceof Error
          ? error.message
          : String(error);
    console.error("ElevenLabs could not summarize a call:", reason);
    return Response.json({ summary: null });
  }
}
