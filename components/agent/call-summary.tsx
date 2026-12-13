"use client";

import { Phone } from "lucide-react";
import type { CallRecord } from "@/components/agent/chat-state";

/** "2:05", or "1:02:05" for a long call. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

const ENDED: Record<CallRecord["endedBy"], string> = {
  user: "You ended the call.",
  agent: "India ended the call.",
  dropped: "The call dropped.",
};

/**
 * What a finished call leaves in the chat: how long it was, what came of it
 * on the map, a written summary, and the transcript, which is folded away
 * until it is wanted.
 */
export function CallSummary({ call }: { call: CallRecord }) {
  const seconds = (call.endedAt - call.startedAt) / 1000;
  const spoke = call.turns.length > 0;
  return (
    <section aria-label="Call summary" className="min-w-0 rounded-2xl border border-border bg-card p-3.5 text-[13px] leading-[1.65]">
      <header className="flex items-center gap-2 font-medium">
        <span className="flex size-7 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600">
          <Phone aria-hidden="true" className="size-3.5" />
        </span>
        <span>Call with India</span>
        <span className="text-muted-foreground tabular-nums">· {formatDuration(seconds)}</span>
      </header>

      {call.summaryPending ? (
        <p className="voice-shimmer mt-2.5 font-medium">Writing up the call…</p>
      ) : call.summary ? (
        <p className="mt-2.5 text-foreground">{call.summary}</p>
      ) : !spoke ? (
        <p className="mt-2.5 text-muted-foreground">Nothing was said on this call.</p>
      ) : null}

      {call.findings.length > 0 && (
        <div className="mt-2.5">
          <h3 className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Findings</h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            {call.findings.map((finding, i) => (
              <li key={i}>{finding}</li>
            ))}
          </ul>
        </div>
      )}

      {spoke && (
        <details className="group mt-2.5 border-t border-border pt-2.5">
          <summary className="cursor-pointer text-[11px] font-semibold tracking-wide text-muted-foreground uppercase select-none">
            Transcript · {call.turns.length} {call.turns.length === 1 ? "line" : "lines"}
          </summary>
          <ol className="mt-2 space-y-2">
            {call.turns.map((turn, i) => (
              <li key={i}>
                <span className="font-medium">{turn.role === "user" ? "You" : "India"}</span>
                <span className="text-muted-foreground tabular-nums">
                  {" "}
                  · {formatDuration((turn.at - call.startedAt) / 1000)}
                </span>
                <p className="break-words whitespace-pre-wrap">{turn.text}</p>
              </li>
            ))}
          </ol>
        </details>
      )}

      <p className="mt-2.5 text-[11px] text-muted-foreground">{ENDED[call.endedBy]}</p>
    </section>
  );
}
