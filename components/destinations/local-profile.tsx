"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgeCheck, ChevronLeft, ChevronRight, Clock, Languages, MapPin, ShieldCheck, Sun } from "lucide-react";
import { SectionTitle, eyebrow, primaryButton, quietButton } from "@/components/milano/profile-parts";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABEL,
  TYPE_LABEL,
  destinationById,
  hoursLabel,
  languageList,
  localsOf,
  lookOf,
  meetingHref,
  poisOfLocal,
  posterOf,
  priceLabel,
  profileHref,
  videoOf,
  type Category,
  type Destination,
  type LocalProfile,
  type Poi,
} from "./catalog";
import { VideoStage } from "@/components/milano/video-stage";
import { LocalAvatar, PoiTile, poiClips } from "./parts";
import "@/components/milano/milano.css";
import "./destinations.css";

function MeetLink({ local, from, className, children }: { local: LocalProfile; from: string; className: string; children: React.ReactNode }) {
  return (
    <Link
      href={meetingHref(local)}
      onClick={() => track("meeting_clicked", local.destinationId, { localId: local.id, from })}
      className={className}
    >
      {children}
    </Link>
  );
}

export function DestinationLocalProfile({ id, destinationId }: { id: string; destinationId: string }) {
  const destination = destinationById(destinationId) as Destination;
  const local = localsOf(destinationId).find((item) => item.id === id) as LocalProfile;
  const look = lookOf(destination);
  const pois = poisOfLocal(destination, local);
  const others = localsOf(destinationId).filter((item) => item.id !== id);
  const [watching, setWatching] = useState<string | null>(null);
  const certified = local.type === "guida_certificata";
  const TypeIcon = certified ? ShieldCheck : BadgeCheck;

  return (
    <div className="mx-auto w-full max-w-[72rem] px-5 pt-4 pb-32 md:pb-20">
      <Link
        href={`/cities/${destination.id}`}
        className="mil-press -ml-2 inline-flex h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-medium text-muted-foreground"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />I locals di {destination.name}
      </Link>

      <section className="mil-in mt-4 grid gap-8 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] md:items-end md:gap-14">
        <IntroVideo local={local} poi={pois[0]} tint={look.tint} className="aspect-[4/5] w-full" />
        <div className="min-w-0 md:pb-2">
          <span className={eyebrow}>
            {destination.name} · {local.city}
          </span>
          <h1 className="mt-3 text-5xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance break-words">{local.name}</h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
              <TypeIcon aria-hidden="true" className="size-4 text-primary" />
              {TYPE_LABEL[local.type]}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Languages aria-hidden="true" className="size-4 text-muted-foreground" />
              Parla {languageList(local.languages)}
            </span>
          </div>
          <p className="mt-6 max-w-[60ch] text-base leading-relaxed text-pretty">{local.bio}</p>
          {local.interests.length ? (
            <ul aria-label="Cosa ama" className="mt-5 flex flex-wrap gap-2">
              {local.interests.map((interest) => (
                <li
                  key={interest}
                  className="rounded-full px-3 py-1 text-sm font-semibold"
                  style={{ background: look.tint, color: look.ink }}
                >
                  {CATEGORY_LABEL[interest as Category] ?? interest}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <MeetLink local={local} from="intro" className={primaryButton}>
              Organizza un incontro
            </MeetLink>
            <a href="#posti" className={quietButton}>
              I suoi posti
            </a>
          </div>
        </div>
      </section>

      <div className="mt-20 grid gap-14 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-16">
          <section id="posti" aria-labelledby="posti-title" className="scroll-mt-28">
            <SectionTitle id="posti-title">I posti di {local.name}</SectionTitle>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-normal text-pretty text-muted-foreground">
              Sono i posti dove porta i viaggiatori. Nel tuo itinerario compaiono con il suo nome accanto.
            </p>
            <ul className="mt-6 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {pois.map((poi) => (
                <li key={poi.id} className="min-w-0">
                  <PoiTile
                    poi={poi}
                    onWatch={() => setWatching(poi.id)}
                    className="aspect-[4/5]"
                  />
                  <p className="mt-3 text-sm leading-normal text-pretty">{poi.description}</p>
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <li className="flex items-center gap-1.5">
                      <Clock aria-hidden="true" className="size-4 shrink-0" />
                      Visita di {hoursLabel(poi.visitHours)}
                    </li>
                    {poi.bestTime ? (
                      <li className="flex items-center gap-1.5">
                        <Sun aria-hidden="true" className="size-4 shrink-0" />
                        {poi.bestTime}
                      </li>
                    ) : null}
                  </ul>
                </li>
              ))}
            </ul>
            {watching ? <VideoStage clips={poiClips(pois, { local: () => local })} current={watching} onChange={setWatching} /> : null}
          </section>

          {others.length ? (
            <section aria-labelledby="altri">
              <SectionTitle id="altri">Gli altri locals di {destination.name}</SectionTitle>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {others.map((other) => (
                  <li key={other.id}>
                    <Link
                      href={profileHref(other)}
                      className="mil-press mil-card flex min-h-11 items-center gap-3 rounded-3xl bg-card p-4"
                    >
                      <LocalAvatar local={other} size={48} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-base leading-snug font-semibold">{other.name}</span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {TYPE_LABEL[other.type]} · {other.city}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="md:sticky md:top-28 md:self-start">
          <MeetPanel local={local} />
        </aside>
      </div>

      <MobileBar local={local} />
    </div>
  );
}

function IntroVideo({ local, poi, tint, className }: { local: LocalProfile; poi?: Poi; tint: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const src = poi ? videoOf(poi.id) : null;

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.play().catch(() => {});
  }, []);

  return (
    <div className={cn("relative overflow-hidden rounded-3xl", className)} style={{ background: tint }}>
      {poi && src ? (
        <video
          ref={ref}
          src={src}
          poster={posterOf(poi.id)}
          muted
          loop
          playsInline
          preload="auto"
          aria-label={`Video: ${poi.name}`}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <span className="pointer-events-none absolute inset-0 rounded-3xl outline outline-1 -outline-offset-1 outline-black/10" />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-5">
        <span className="rounded-full p-1" style={{ background: tint }}>
          <LocalAvatar local={local} size={64} />
        </span>
        {poi ? (
          <span className="min-w-0 pb-1 text-white">
            <span className="flex items-center gap-1 text-[11px] font-semibold tracking-[0.06em] uppercase opacity-80">
              <MapPin aria-hidden="true" className="size-3" />
              {poi.city}
            </span>
            <span className="block text-base leading-snug font-semibold text-pretty">{poi.name}</span>
          </span>
        ) : null}
      </div>
    </div>
  );
}

function MeetPanel({ local }: { local: LocalProfile }) {
  return (
    <section id="incontro" aria-labelledby="incontro-title" className="mil-card scroll-mt-28 rounded-3xl bg-card p-5">
      <h2 id="incontro-title" className="text-lg leading-snug font-semibold tracking-[-0.01em] text-balance">
        Incontra {local.name}
      </h2>
      <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">
        A {local.city} · parla {languageList(local.languages)}
      </p>
      <dl className="mt-5 grid gap-3 rounded-2xl bg-muted px-4 py-4 text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Prezzo</dt>
          <dd className="text-base font-semibold tabular-nums">{priceLabel(local)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Durata</dt>
          <dd className="font-semibold">{local.meetDuration}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted-foreground">Chi è</dt>
          <dd className="font-semibold">{TYPE_LABEL[local.type]}</dd>
        </div>
      </dl>
      <MeetLink local={local} from="panel" className={cn(primaryButton, "mt-4 w-full")}>
        Organizza un incontro
      </MeetLink>
      <p className="mt-2.5 text-center text-sm text-muted-foreground">Scegli il giorno al passo successivo.</p>
    </section>
  );
}

function MobileBar({ local }: { local: LocalProfile }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const panel = document.getElementById("incontro");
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
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold tabular-nums">{priceLabel(local)}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{local.meetDuration}</p>
        </div>
        <MeetLink local={local} from="bar" className={primaryButton}>
          Organizza un incontro
        </MeetLink>
      </div>
    </div>
  );
}
