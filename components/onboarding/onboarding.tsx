"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { Stamp } from "@/components/cities/stamp";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { answerLabel, CITY, INTERESTS, ROW_LABEL, tripCity, type SavedProfile, type StepId } from "./copy";
import "./onboarding.css";
import { useSavedProfile } from "./saved";
import { ProgressHeader, StepScreen } from "./screen";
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
  return "Il tuo viaggio";
}

type Row = { id: string; label: string; value: string; chips: string[]; pending: boolean; current: boolean };

type Page = { tint: string; ink: string; words: string };

function tripPage(city: string | null): Page {
  return {
    tint: "oklch(0.87 0.16 92)",
    ink: "oklch(0.36 0.14 358)",
    words: city ? `${city} · in viaggio · indi ·` : "In viaggio · indi ·",
  };
}
const LOCAL_PAGE: Page = { tint: "oklch(0.87 0.15 122)", ink: "oklch(0.3 0.07 125)", words: `${CITY} · local · indi ·` };

const TILTS = ["-3deg", "2deg", "-1.5deg", "3deg", "-2deg"];

type Ready = RefObject<boolean>;

/** True only for elements that mount after the first paint, so a restored profile doesn't replay its entrances. */
function useEnters(ready: Ready) {
  const [enters] = useState(() => ready.current);
  return enters;
}

function Passport({
  id,
  title,
  page,
  rows,
  ready,
  place,
}: {
  id: string;
  title: string;
  page: Page;
  rows: Row[];
  ready: Ready;
  place: string;
}) {
  const filled = rows.filter((row) => !row.pending).length;
  const [prevFilled, setPrevFilled] = useState(filled);
  const [stamps, setStamps] = useState(0);
  if (filled !== prevFilled) {
    setPrevFilled(filled);
    if (filled > prevFilled) setStamps((n) => n + 1);
  }
  const code = `P<ITA${place.toUpperCase()}<<INDI<<${String(filled).padStart(2, "0")}`.padEnd(44, "<");
  return (
    <div
      className="onb-passport relative overflow-hidden rounded-[1.75rem]"
      style={{ background: page.tint, color: page.ink }}
    >
      <div className="relative p-6 pb-5">
        <PassportStamp key={stamps} id={id} words={page.words} ready={ready} />
        <span className="block text-[13px] font-semibold tracking-[0.08em] uppercase">Passaporto INDI</span>
        <h2 className="mt-1 pr-20 text-3xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance">{title}</h2>
        <p className="mt-2 pr-20 text-sm leading-snug text-pretty opacity-85">Quello che INDI sa di te, fin qui.</p>
      </div>

      <div aria-hidden="true" className="relative">
        <span className="absolute top-1/2 -left-3.5 size-7 -translate-y-1/2 rounded-full bg-background" />
        <span className="absolute top-1/2 -right-3.5 size-7 -translate-y-1/2 rounded-full bg-background" />
        <span className="mx-5 block border-t-2 border-dashed border-current opacity-35" />
      </div>

      <dl className="flex flex-col gap-4 p-6 pt-5">
        {rows.map((row) => (
          <PassportRow key={row.id} row={row} page={page} ready={ready} />
        ))}
      </dl>

      <p
        aria-hidden="true"
        className="overflow-hidden px-6 pb-5 font-mono text-[11px] tracking-[0.2em] whitespace-nowrap opacity-45 select-none"
      >
        {code}
      </p>
    </div>
  );
}

function PassportStamp({ id, words, ready }: { id: string; words: string; ready: Ready }) {
  const enters = useEnters(ready);
  return (
    <Stamp
      id={id}
      words={words}
      className={cn("absolute top-4 right-4 size-20 rotate-[-12deg] opacity-80", enters && "onb-thump")}
    />
  );
}

function PassportRow({ row, page, ready }: { row: Row; page: Page; ready: Ready }) {
  const enters = useEnters(ready);
  return (
    <div
      className={cn(
        "relative",
        row.current && "before:absolute before:inset-y-0.5 before:-left-3 before:w-0.5 before:rounded-full before:bg-current",
        enters && "onb-row-in",
      )}
    >
      <dt className="text-[11px] font-semibold tracking-[0.08em] uppercase opacity-75">{row.label}</dt>
      {row.pending ? (
        <dd className="mt-1.5">
          <span className="inline-block rounded-full border border-dashed border-current px-2.5 py-0.5 text-sm opacity-70">
            {row.value}
          </span>
        </dd>
      ) : (
        <PassportValue key={row.chips.length ? "chips" : "value"} row={row} page={page} ready={ready} />
      )}
    </div>
  );
}

function PassportValue({ row, page, ready }: { row: Row; page: Page; ready: Ready }) {
  const enters = useEnters(ready);
  if (row.chips.length) {
    return (
      <dd className={cn("mt-2 flex flex-wrap gap-1.5", enters && "onb-ink")}>
        {row.chips.map((chip, i) => (
          <span
            key={chip}
            className="onb-tint rounded-full px-2.5 py-0.5 text-sm font-semibold"
            style={{ background: page.ink, color: page.tint, rotate: TILTS[i % TILTS.length] }}
          >
            {chip}
          </span>
        ))}
      </dd>
    );
  }
  return (
    <dd className={cn("mt-1 text-base leading-normal font-medium text-pretty break-words tabular-nums", enters && "onb-ink")}>
      {row.value}
    </dd>
  );
}

export function Onboarding() {
  const saved = useSavedProfile();
  if (saved === undefined) return <div className="flex-1 bg-background" />;
  return <OnboardingFlow saved={saved} />;
}

function OnboardingFlow({ saved }: { saved: SavedProfile | null }) {
  const flow = useOnboarding(saved);
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
  }, []);

  // Counted when the traveler steps into the last travel screen, not when a saved profile reopens on it.
  const lastStep = useRef(flow.step);
  useEffect(() => {
    const before = lastStep.current;
    lastStep.current = flow.step;
    if (flow.step !== "unlock" || before === "unlock" || !flow.answers.city) return;
    track("questionnaire_completed", flow.answers.city, {
      days: flow.answers.days ?? 0,
      pace: flow.answers.pace ?? "",
      interests: flow.answers.interests.join(","),
      group: flow.answers.group ?? "",
      meet: flow.answers.meet ?? "",
    });
  }, [flow.step, flow.answers]);
  const rows = flow.steps.slice(0, flow.index + 1).map((step) => {
    const value = answerLabel(step, flow.answers);
    const current = step === flow.step;
    const chips =
      step === "interests" || step === "loves"
        ? INTERESTS.filter((item) => flow.answers.interests.includes(item.value)).map((item) => item.label)
        : [];
    return {
      id: step,
      label: ROW_LABEL[step],
      value: value ?? (current ? "Ancora da dire" : "Saltata"),
      chips,
      pending: !value,
      current,
    };
  });
  const latest = [...rows].reverse().find((row) => !row.pending)?.value ?? "Il passaporto si riempie qui";
  const title = cardTitle(flow.step, flow.answers.role);
  const localStep = LOCAL.includes(flow.step);
  const going = tripCity(flow.answers)?.name ?? null;
  const page = localStep ? LOCAL_PAGE : tripPage(going);
  const place = localStep ? CITY : (going ?? "VIAGGIO");

  return (
    <div className="flex flex-1 flex-col bg-background">
      <div className="mx-auto my-auto w-full max-w-[60rem] px-5 py-8">
        <ProgressHeader step={flow.step} />
        {/* Each passport sits where it shows, so tab and reading order follow the screen: above the step on a phone, beside it after. */}
        <div className="grid items-start gap-8 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div className="min-w-0 md:hidden">
            <details className="group">
              <summary
                className="onb-passport flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-[1.75rem] py-3 pr-3 pl-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden"
                style={{ background: page.tint, color: page.ink }}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-semibold tracking-[0.08em] uppercase opacity-75 group-open:hidden">
                    Apri il passaporto
                  </span>
                  <span className="hidden text-[11px] font-semibold tracking-[0.08em] uppercase opacity-75 group-open:block">
                    Chiudi il passaporto
                  </span>
                  <span className="mt-1 block truncate text-base leading-snug font-medium group-open:hidden">{latest}</span>
                </span>
                <Stamp id="passport-stamp-mini" words={page.words} className="size-12 shrink-0 rotate-[-12deg] opacity-80 group-open:hidden" />
              </summary>
              <div className="mt-3">
                <Passport id="passport-stamp-sm" title={title} page={page} rows={rows} ready={ready} place={place} />
              </div>
            </details>
          </div>
          <div className="min-w-0">
            <StepScreen key={flow.epoch} flow={flow} />
          </div>
          <div className="hidden min-w-0 md:sticky md:top-24 md:block">
            <Passport id="passport-stamp-md" title={title} page={page} rows={rows} ready={ready} place={place} />
          </div>
        </div>
      </div>
      {/* One tap wipes the whole passport, so it's a tool for testing, not for travelers; they have "Ricomincia" at the end. */}
      {process.env.NODE_ENV !== "production" ? (
        <div className="flex justify-center px-5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-3 text-sm font-medium text-muted-foreground"
            onClick={flow.reset}
          >
            Reset
          </Button>
        </div>
      ) : null}
    </div>
  );
}
