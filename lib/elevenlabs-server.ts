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

/**
 * The written summary ElevenLabs makes of a finished conversation, or null
 * when it is not ready in time or the conversation is not this agent's. The
 * summary takes a few seconds to appear after the call ends, so this waits
 * for it.
 */
export async function getCallSummary(conversationId: string): Promise<string | null> {
  const agentId = getAgentId();
  const client = new ElevenLabsClient();
  for (let attempt = 0; attempt < 10; attempt++) {
    const conversation = await client.conversationalAi.conversations.get(conversationId);
    if (conversation.agentId !== agentId) return null;
    if (conversation.status === "failed") return null;
    const summary = conversation.analysis?.transcriptSummary?.trim();
    if (conversation.status === "done" && summary) return summary;
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  return null;
}

/** The voice the agent speaks with, read once from the agent itself. */
let agentVoiceId: Promise<string> | null = null;

/** Reads a written reply aloud, in the agent's own voice. Returns an MP3 stream. */
export async function speakText(text: string): Promise<ReadableStream<Uint8Array>> {
  const client = new ElevenLabsClient();
  agentVoiceId ??= client.conversationalAi.agents
    .get(getAgentId())
    .then((agent) => {
      const voiceId = agent.conversationConfig?.tts?.voiceId;
      if (!voiceId) throw new Error("The agent has no voice.");
      return voiceId;
    })
    .catch((error) => {
      agentVoiceId = null;
      throw error;
    });
  return client.textToSpeech.convert(await agentVoiceId, {
    text,
    modelId: "eleven_flash_v2_5",
    outputFormat: "mp3_44100_128",
  });
}
