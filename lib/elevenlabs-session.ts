/**
 * The contract for starting a conversation with the ElevenLabs agent.
 *
 * Shared by the browser and the server route. Nothing here touches the API
 * key, so it is safe to import from client components.
 */

export const AGENT_SESSION_ENDPOINT = "/api/elevenlabs/session";

/** `chat` is text only; `voice` uses the microphone and speaker. */
export type AgentSessionMode = "chat" | "voice";

/**
 * A short-lived credential minted by the server. Voice conversations run over
 * WebRTC and need a token; text-only conversations run over WebSocket and need
 * a signed URL.
 */
export type AgentSessionResponse =
  | { conversationToken: string }
  | { signedUrl: string };

/** The credential a given mode produces. */
export type AgentSessionFor<T extends AgentSessionMode> = T extends "voice"
  ? { conversationToken: string }
  : { signedUrl: string };
