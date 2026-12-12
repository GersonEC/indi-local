import type { Metadata } from "next";
import { AgentChat } from "@/components/agent/agent-chat";

export const metadata: Metadata = {
  title: "Chat",
  description: "Talk to Indi Assistant by text or voice.",
};

export default function ChatPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-8 sm:px-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Indi Assistant</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Message the assistant, or use the microphone to talk.
        </p>
      </header>
      <AgentChat />
    </div>
  );
}
