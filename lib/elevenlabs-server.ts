import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import agents from "@/agents.json";
import type {
  AgentSessionMode,
  AgentSessionResponse,
} from "@/lib/elevenlabs-session";

/**
 * Server only. Reads ELEVENLABS_API_KEY from the environment, which Next.js
 * loads from `.env` when the app starts. Never import this from a client
 * component: the key must not reach the browser.
 */

/** The agent's ID, as the ElevenLabs CLI records it in `agents.json`. */
function getAgentId(): string {
  const agentId = agents.agents.find((entry) => entry.id)?.id;
  if (!agentId) {
    throw new Error("No agent is registered in agents.json.");
  }
  return agentId;
}

/** Mints the credential that lets the browser start one conversation. */
export async function createAgentSession(
  mode: AgentSessionMode,
): Promise<AgentSessionResponse> {
  const agentId = getAgentId();
  // With no options, the SDK reads ELEVENLABS_API_KEY from the environment.
  const client = new ElevenLabsClient();

  if (mode === "voice") {
    const { token } = await client.conversationalAi.conversations.getWebrtcToken({
      agentId,
    });
    return { conversationToken: token };
  }

  const { signedUrl } = await client.conversationalAi.conversations.getSignedUrl({
    agentId,
  });
  return { signedUrl };
}
