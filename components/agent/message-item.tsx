"use client";

import { Sparkles } from "lucide-react";
import Image from "next/image";
import { Streamdown } from "streamdown";
import type { ChatMessage } from "@/components/agent/chat-state";
import type { Profile } from "@/lib/profiles";
import { cn } from "@/lib/utils";

/** Layout and styling follow the Vercel Chatbot template's message rendering. */

export function MessageItem({ message }: { message: ChatMessage }) {
  if (message.role === "notice") {
    return (
      <div className="w-full text-center text-muted-foreground text-xs">
        {message.text}
        <span className="ml-2 text-[11px]">{formatTime(message.at)}</span>
      </div>
    );
  }

  const fromUser = message.role === "user";

  return (
    <div
      className={cn(
        "group/message w-full",
        !fromUser && "animate-[fade-up_0.25s_cubic-bezier(0.22,1,0.36,1)]",
      )}
      data-role={message.role}
    >
      {fromUser ? (
        <div className="flex flex-col items-end gap-2">
          <div className="w-fit max-w-[min(80%,56ch)] rounded-2xl rounded-br-lg border border-primary/20 bg-primary px-3.5 py-2 text-[13px] leading-[1.65] text-primary-foreground break-words whitespace-pre-wrap shadow-[var(--shadow-card)]">
            {message.text}
          </div>
          <time
            dateTime={new Date(message.at).toISOString()}
            className="px-1 text-[11px] text-muted-foreground"
          >
            {formatTime(message.at)}
          </time>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="flex h-[21px] shrink-0 items-center">
            <div className="flex size-7 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground ring-1 ring-border/50">
              <Sparkles className="size-[13px]" />
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {message.cards && message.cards.length > 0 ? (
              <ProfileCards cards={message.cards} />
            ) : message.streaming && !message.text ? (
              <span className="voice-shimmer text-[13px] leading-[1.65] font-medium">
                Thinking…
              </span>
            ) : (
              <div className="min-w-0 max-w-full overflow-hidden text-[13px] leading-[1.65] text-foreground">
                <Streamdown>{message.text}</Streamdown>
              </div>
            )}
            <time
              dateTime={new Date(message.at).toISOString()}
              className="text-[11px] text-muted-foreground"
            >
              {formatTime(message.at)}
            </time>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileCards({ cards }: { cards: Profile[] }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {cards.map((profile) => (
        <div
          className="flex items-start gap-3 rounded-2xl border border-border/50 bg-card p-3 shadow-[var(--shadow-card)]"
          key={profile.id}
        >
          <Image
            alt={profile.name}
            className="size-11 shrink-0 rounded-full object-cover"
            height={44}
            src={profile.image}
            width={44}
          />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground text-sm">{profile.name}</p>
            <p className="text-muted-foreground text-xs">{profile.role}</p>
            <p className="mt-1 text-[13px] leading-[1.5] text-foreground/90">
              {profile.headline}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {profile.skills.map((skill) => (
                <span
                  className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
                  key={skill}
                >
                  {skill}
                </span>
              ))}
            </div>
            <p className="mt-2 text-muted-foreground text-[11px]">
              {profile.location} · {profile.yearsOfExperience} yrs experience
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatTime(at: number): string {
  return new Date(at).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
