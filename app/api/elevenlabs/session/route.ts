import { ElevenLabsError } from "@elevenlabs/elevenlabs-js";
import { createAgentSession } from "@/lib/elevenlabs-server";
import type { AgentSessionMode } from "@/lib/elevenlabs-session";

const MODES: readonly AgentSessionMode[] = ["chat", "voice"];

export async function POST(request: Request) {
  // Every conversation is billed, so only the app's own pages may mint a
  // credential for one.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json(
      { error: "Cross-origin requests are not allowed." },
      { status: 403 },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const requested =
    typeof body === "object" && body !== null && "mode" in body
      ? body.mode
      : undefined;
  const mode = MODES.find((candidate) => candidate === requested);
  if (!mode) {
    return Response.json(
      { error: 'Expected a JSON body like {"mode":"chat"}.' },
      { status: 400 },
    );
  }

  try {
    const session = await createAgentSession(mode);
    return Response.json(session, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Log the status and message only, in case the error carries the request.
    const reason =
      error instanceof ElevenLabsError
        ? `${error.statusCode} ${error.message}`
        : error instanceof Error
          ? error.message
          : String(error);
    console.error("ElevenLabs could not start a conversation:", reason);
    return Response.json(
      { error: "ElevenLabs could not start a conversation. Try again." },
      { status: 502 },
    );
  }
}
