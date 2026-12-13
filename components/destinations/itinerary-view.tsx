"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Bus, Car, ChevronLeft, ChevronRight, Clock, Lock, Plane, Ship, Sun, Train, Utensils } from "lucide-react";
import { eyebrow, primaryButton, quietButton } from "@/components/milano/profile-parts";
import { INTERESTS, PACES } from "@/components/onboarding/copy";
import { useSavedProfile } from "@/components/onboarding/saved";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import {
  ITINERARY_PRICE,
  checkoutHref,
  destinationById,
  formatEuro,
  hoursLabel,
  languageList,
  lookOf,
  posterOf,
  profileHref,
  type Destination,
} from "./catalog";
import { LocalAvatar } from "./parts";
import { durationMinutes, planTrip, prefsFromAnswers, type Leg, type PlannedDay, type TripPlan } from "./plan";
import "@/components/milano/milano.css";
import "./destinations.css";

const TRAVEL_START = 8 * 60;

function clock(minutes: number) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function LegIcon({ mode }: { mode: string }) {
  const text = mode.toLowerCase();
  const Icon = /volo/.test(text) ? Plane : /auto/.test(text) ? Car : /barca|traghetto/.test(text) ? Ship : /treno|shinkansen|metro|ktx/.test(text) ? Train : Bus;
  return <Icon aria-hidden="true" className="size-4 shrink-0" />;
}

export function usePlan(destination: Destination) {
  const saved = useSavedProfile();
  const answers = saved?.answers;
  const plan = useMemo(() => (saved === undefined ? null : planTrip(destination, prefsFromAnswers(answers))), [destination, saved, answers]);
  return { plan, answers, ready: saved !== undefined, personal: Boolean(answers?.interests.length || answers?.days) };
}

export function ItineraryView({ id }: { id: string }) {
  const destination = destinationById(id) as Destination;
  const { plan, answers, ready, personal } = usePlan(destination);
  const look = lookOf(destination);

  const viewed = useRef(false);
  useEffect(() => {
    if (!plan || viewed.current) return;
    viewed.current = true;
    track("itinerary_viewed", destination.id, { days: plan.days.length, stops: plan.days.reduce((n, d) => n + d.stops.length, 0) });
  }, [plan, destination.id]);

  const interestLabels = (answers?.interests ?? []).map((value) => INTERESTS.find((item) => item.value === value)?.label ?? value);
  const pace = PACES.find((item) => item.value === answers?.pace)?.label;

  return (
    <div className="mx-auto w-full max-w-[48rem] px-5 pt-4 pb-32 md:pb-20">
      <Link
        href={`/cities/${destination.id}`}
        className="mil-press -ml-2 inline-flex h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-medium text-muted-foreground"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        La mappa di {destination.name}
      </Link>

      <header className="mil-in mt-4">
        <span className={eyebrow}>Itinerario AI · {destination.name}</span>
        <h1 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
          {plan ? `Il tuo ${destination.name} in ${plan.days.length} ${plan.days.length === 1 ? "giorno" : "giorni"}` : `Il tuo ${destination.name}`}
        </h1>
        {plan ? (
          <p className="mt-3 text-base leading-snug text-pretty text-muted-foreground">
            {plan.cities.join(" → ")}
            {interestLabels.length ? ` · per ${interestLabels.join(", ")}` : ""}
            {pace ? ` · ritmo ${pace.toLowerCase()}` : ""}
          </p>
        ) : null}
        {ready && !personal ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4" style={{ background: look.tint, color: look.ink }}>
            <p className="max-w-[40ch] text-sm leading-snug font-semibold text-pretty">
              Questo è un itinerario per tutti i gusti. Dimmi cosa ti piace e lo rifaccio su di te.
            </p>
            <Link href="/onboarding" className="mil-press mil-dark inline-flex h-11 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background select-none">
              Personalizza
            </Link>
          </div>
        ) : ready ? (
          <Link href="/onboarding" className={cn(quietButton, "mt-5")}>
            Cambia preferenze
          </Link>
        ) : null}
      </header>

      {plan ? (
        <Days destination={destination} plan={plan} />
      ) : (
        <div aria-hidden="true" className="mt-10 h-[28rem] animate-pulse rounded-3xl bg-muted" />
      )}
    </div>
  );
}

function Days({ destination, plan }: { destination: Destination; plan: TripPlan }) {
  const [first, ...rest] = plan.days;
  const locked = rest.length;
  return (
    <>
      <div className="mt-10">
        <DayCard day={first} />
      </div>
      {locked ? (
        <div className="relative mt-6 min-h-[30rem]">
          <div aria-hidden="true" inert className="dst-locked grid max-h-[44rem] gap-6 overflow-hidden">
            {rest.slice(0, 2).map((day) => (
              <DayCard key={day.day} day={day} />
            ))}
          </div>
          <div className="absolute inset-x-0 top-10">
            <Paywall destination={destination} plan={plan} />
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <Paywall destination={destination} plan={plan} />
        </div>
      )}
      <DownloadBar destination={destination} plan={plan} />
    </>
  );
}

function DownloadLink({ destination, plan, from, className }: { destination: Destination; plan: TripPlan; from: string; className: string }) {
  return (
    <Link
      href={checkoutHref(destination)}
      onClick={() => track("itinerary_download_clicked", destination.id, { days: plan.days.length, from })}
      className={className}
    >
      Scarica l’itinerario completo · {formatEuro(ITINERARY_PRICE)}
    </Link>
  );
}

function Paywall({ destination, plan }: { destination: Destination; plan: TripPlan }) {
  const others = plan.days.length - 1;
  const stops = plan.days.reduce((n, d) => n + d.stops.length, 0);
  const locals = new Set(plan.days.flatMap((d) => d.stops.flatMap((s) => (s.local ? [s.local.id] : []))));
  return (
    <section id="scarica" aria-labelledby="scarica-title" className="mil-float mx-auto max-w-[30rem] rounded-3xl bg-card p-6">
      <span className="grid size-11 place-items-center rounded-full bg-muted">
        <Lock aria-hidden="true" className="size-5" />
      </span>
      <h2 id="scarica-title" className="mt-4 text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">
        {others ? `Gli altri ${others === 1 ? "giorno è pronto" : `${others} giorni sono pronti`}` : "Portalo con te in viaggio"}
      </h2>
      <ul className="mt-3 grid gap-1.5 text-sm leading-snug text-pretty text-muted-foreground">
        <li>Tutte le {stops} tappe, in ordine e con gli orari</li>
        {plan.cities.length > 1 ? <li>Come spostarti tra {languageList(plan.cities)}, e quanto ci metti</li> : null}
        <li>Dove mangiare, giorno per giorno</li>
        {locals.size ? <li>I {locals.size} local che ti fanno vivere le tappe</li> : null}
      </ul>
      <DownloadLink destination={destination} plan={plan} from="paywall" className={cn(primaryButton, "mt-5 w-full")} />
    </section>
  );
}

function DownloadBar({ destination, plan }: { destination: Destination; plan: TripPlan }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const panel = document.getElementById("scarica");
    if (!panel) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0.1 });
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      inert={hidden}
      data-hidden={hidden ? "" : undefined}
      className="mil-bar fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <DownloadLink destination={destination} plan={plan} from="bar" className={cn(primaryButton, "w-full")} />
    </div>
  );
}

function Legs({ legs }: { legs: Leg[] }) {
  const ends = legs.reduce<number[]>((acc, leg) => [...acc, (acc.at(-1) ?? TRAVEL_START) + durationMinutes(leg.duration)], []);
  return (
    <ol aria-label="Spostamenti" className="mt-5 grid gap-2">
      {legs.map((leg, i) => {
        const start = ends[i - 1] ?? TRAVEL_START;
        const at = ends[i];
        return (
          <li key={i} className="flex items-start gap-3 rounded-2xl bg-muted px-4 py-3">
            <span className="mt-0.5">
              <LegIcon mode={leg.mode} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm leading-snug font-semibold">
                {leg.from} → {leg.to}
              </span>
              <span className="block text-sm leading-snug text-muted-foreground">
                {leg.mode} · {leg.duration}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {clock(start)}
              <span className="font-normal text-muted-foreground"> – {clock(at)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DayCard({ day }: { day: PlannedDay }) {
  const stopIds = new Set(day.stops.map((stop) => stop.poi.id));
  return (
    <section aria-labelledby={`giorno-${day.day}`} className="mil-card rounded-3xl bg-card p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`giorno-${day.day}`} className="text-2xl leading-tight font-semibold tracking-[-0.02em]">
          Giorno {day.day} <span className="text-muted-foreground">· {day.city}</span>
        </h2>
        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{day.stops.length} tappe</span>
      </div>

      {day.legs.length ? <Legs legs={day.legs} /> : null}

      <ol className="mt-6">
        {day.stops.map((stop, index) => (
          <li key={stop.poi.id} className="relative grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 pb-7 last:pb-0">
            {index < day.stops.length - 1 ? <span aria-hidden="true" className="absolute top-8 bottom-1 left-[1.6rem] w-px bg-border" /> : null}
            <span className="relative grid h-7 place-items-center self-start rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">
              {stop.start}
            </span>
            <div className="min-w-0">
              <div className="flex gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posterOf(stop.poi.id)}
                  alt=""
                  width={72}
                  height={90}
                  loading="lazy"
                  className="aspect-[4/5] w-[4.5rem] shrink-0 rounded-xl bg-muted object-cover outline outline-1 -outline-offset-1 outline-black/10"
                />
                <div className="min-w-0">
                  <p className="text-base leading-snug font-semibold text-pretty break-words">{stop.poi.name}</p>
                  <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">{stop.poi.description}</p>
                </div>
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <li className="flex items-center gap-1.5">
                  <Clock aria-hidden="true" className="size-4 shrink-0" />
                  Visita di {hoursLabel(stop.poi.visitHours)}
                </li>
                {stop.poi.bestTime ? (
                  <li className="flex items-center gap-1.5">
                    <Sun aria-hidden="true" className="size-4 shrink-0" />
                    Meglio: {stop.poi.bestTime}
                  </li>
                ) : null}
              </ul>
              {stop.local ? (
                <Link
                  href={profileHref(stop.local)}
                  className="mil-press mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-muted py-1.5 pr-4 pl-1.5 text-sm font-semibold select-none"
                >
                  <LocalAvatar local={stop.local} size={32} />
                  Vivi questa tappa con {stop.local.name}
                  <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
                </Link>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      {day.meals.length ? (
        <div className="mt-7 border-t border-border pt-5">
          <h3 className="flex items-center gap-2 text-base leading-snug font-semibold">
            <Utensils aria-hidden="true" className="size-4" />
            Dove mangiare
          </h3>
          <ul className="mt-3 grid gap-2">
            {day.meals.map((meal) => {
              const planned = day.stops.find((stop) => stop.poi.id === meal.id);
              return (
                <li key={meal.id} className="text-sm leading-snug text-pretty">
                  <span className="font-semibold">{meal.name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {stopIds.has(meal.id) && planned ? `in programma alle ${planned.start}` : meal.description}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
