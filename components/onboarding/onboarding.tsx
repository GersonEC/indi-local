"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { answerLabel, ROW_LABEL, type SavedProfile, type StepId } from "./copy";
import "./onboarding.css";
import { ProgressHeader, raisedShadow, StepScreen } from "./screen";
import { useOnboarding } from "./use-onboarding";

const LOCAL: StepId[] = [
  "whoLocal",
  "place",
  "loves",
  "offers",
  "secret",
  "langs",
  "price",
  "proof",
  "contact",
  "ready",
];

function cardTitle(step: StepId, role?: string) {
  if (LOCAL.includes(step) && role === "both") return "Viaggio e città";
  if (LOCAL.includes(step)) return "La tua città";
  if (step === "role") return "Il profilo";
  return "Il tuo viaggio";
}

type Row = { id: string; label: string; value: string; pending: boolean; current: boolean };

function ProfileCard({ title, rows, stamp }: { title: string; rows: Row[]; stamp: boolean }) {
  return (
    <div className={cn("rounded-3xl bg-card p-5", raisedShadow)}>
      <h2 className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">{title}</h2>
      <p className="mt-2 text-sm leading-snug text-pretty text-muted-foreground">
        Quello che INDI sa di te, fin qui.
      </p>
      <dl className="mt-5 flex flex-col gap-4">
        {rows.map((row) => (
          <div
            key={row.id}
            className={cn(row.current && "border-s-2 border-foreground ps-3", row.current && stamp && "onb-stamp")}
          >
            <dt className="text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">
              {row.label}
            </dt>
            <dd
              className={cn(
                "mt-1 text-base leading-normal text-pretty break-words tabular-nums",
                row.pending && "text-muted-foreground",
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Onboarding({ saved }: { saved: SavedProfile | null }) {
  const flow = useOnboarding(saved);
  const rows = flow.steps.slice(0, flow.index + 1).map((step) => {
    const value = answerLabel(step, flow.answers);
    const current = step === flow.step;
    return {
      id: step,
      label: ROW_LABEL[step],
      value: value ?? (current ? "Ancora da dire" : "Saltata"),
      pending: !value,
      current,
    };
  });
  const latest = [...rows].reverse().find((row) => !row.pending)?.value ?? "Il profilo si riempie qui";
  const title = cardTitle(flow.step, flow.answers.role);

  return (
    <div className="flex flex-1 flex-col bg-background">
      <div className="mx-auto my-auto w-full max-w-[60rem] px-5 py-8">
        <ProgressHeader step={flow.step} />
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div className="min-w-0 max-md:order-2">
            <StepScreen key={flow.epoch} flow={flow} />
          </div>
          <div className="min-w-0 max-md:order-1 md:sticky md:top-24">
            <details className="group md:hidden">
              <summary
                className={cn(
                  "flex min-h-11 cursor-pointer list-none items-center rounded-3xl bg-card px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden",
                  raisedShadow,
                )}
              >
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase group-open:hidden">
                    Apri il profilo
                  </span>
                  <span className="hidden text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase group-open:block">
                    Chiudi il profilo
                  </span>
                  <span className="mt-1 block text-base leading-snug text-pretty break-words group-open:hidden">
                    {latest}
                  </span>
                </span>
              </summary>
              <div className="mt-3">
                <ProfileCard title={title} rows={rows} stamp={flow.index > 0} />
              </div>
            </details>
            <div className="hidden md:block">
              <ProfileCard title={title} rows={rows} stamp={flow.index > 0} />
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-center px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          type="button"
          variant="ghost"
          className="h-11 px-3 text-sm font-medium text-muted-foreground"
          onClick={flow.reset}
        >
          Azzera i dati
        </Button>
      </div>
    </div>
  );
}
