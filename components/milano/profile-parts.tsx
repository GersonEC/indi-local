"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { BadgeCheck, Clock, Info, MapPin, Pause, Play, ShieldCheck, Star, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Video } from "./milano";
import {
  LEVELS,
  MIN_REVIEWS_FOR_SCORE,
  average,
  decimal,
  g,
  hasScore,
  reviewCount,
  type Experience,
  type LevelId,
  type Profile,
  type Review,
} from "./profiles";

export const eyebrow = "block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase";
export const primaryButton =
  "mil-press mil-cta inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground select-none";
export const quietButton =
  "mil-press inline-flex h-11 items-center justify-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold text-foreground select-none";
const textLink =
  "rounded-sm font-medium text-foreground underline decoration-foreground/30 decoration-[0.09em] underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out [text-decoration-skip-ink:auto] hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

export function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-xl leading-snug font-semibold tracking-[-0.01em] text-balance">
      {children}
    </h2>
  );
}

function hueOf(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return hash;
}

function PersonAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const hue = hueOf(name);
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full font-semibold select-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.4),
        background: `oklch(0.9 0.04 ${hue})`,
        color: `oklch(0.4 0.07 ${hue})`,
      }}
    >
      {name[0]}
    </span>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const row = [0, 1, 2, 3, 4].map((i) => (
    <Star key={i} aria-hidden="true" className="shrink-0 fill-current" strokeWidth={0} style={{ width: size, height: size }} />
  ));
  return (
    <span role="img" aria-label={`${decimal(value)} su 5`} className="relative inline-flex shrink-0">
      <span className="flex text-foreground/15">{row}</span>
      <span className="absolute inset-y-0 left-0 flex overflow-hidden text-primary" style={{ width: `${(value / 5) * 100}%` }}>
        {row}
      </span>
    </span>
  );
}

export function ScoreInline({ p }: { p: Profile }) {
  if (!hasScore(p)) {
    return (
      <span className="inline-flex h-7 items-center rounded-full bg-accent px-3 text-sm font-semibold whitespace-nowrap">
        {g(p, "Nuova", "Nuovo")} su INDI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap tabular-nums">
      <Star aria-hidden="true" className="size-4 fill-current text-primary" strokeWidth={0} />
      <span className="font-semibold">{decimal(average(p))}</span>
      <span className="sr-only">su 5,</span>
      <span className="text-muted-foreground">· {reviewCount(p)} recensioni</span>
    </span>
  );
}

export function VerifiedInline({ p }: { p: Profile }) {
  if (!p.verified) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
      <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
      {g(p, "Verificata", "Verificato")} da INDI
    </span>
  );
}

export function FeaturedQuote({ p }: { p: Profile }) {
  const review = p.reviews.find((item) => item.featured);
  if (!review) {
    if (!p.secret) return null;
    return (
      <figure className="border-l-2 border-primary pl-5">
        <blockquote className="text-lg leading-snug font-medium text-pretty">“{p.secret}”</blockquote>
        <figcaption className="mt-3 text-sm text-muted-foreground">Il posto segreto di {p.name}</figcaption>
      </figure>
    );
  }
  return (
    <figure className="border-l-2 border-primary pl-5">
      <blockquote className="text-lg leading-snug font-medium text-pretty">“{review.text}”</blockquote>
      <figcaption className="mt-3 flex items-start gap-1.5 text-sm text-muted-foreground">
        <BadgeCheck aria-hidden="true" className="mt-px size-4 shrink-0 text-primary" />
        <span>
          {review.author}, {review.from} · ha incontrato {p.name} a {review.month}
        </span>
      </figcaption>
    </figure>
  );
}

export function ReviewSummary({ p }: { p: Profile }) {
  const count = reviewCount(p);
  if (count === 0) {
    return (
      <div className="rounded-3xl bg-muted px-6 py-8">
        <p className="text-base leading-snug font-semibold text-balance">Ancora nessuna recensione</p>
        <p className="mt-1.5 max-w-[52ch] text-sm leading-normal text-pretty text-muted-foreground">
          {p.name} è {g(p, "nuova", "nuovo")} su INDI. Solo chi {g(p, "la", "lo")} incontra tramite INDI può lasciare una
          recensione: potresti essere il primo.
        </p>
        <a href="#prenota" className={cn(primaryButton, "mt-5")}>
          Chiedi a {p.name}
        </a>
      </div>
    );
  }
  if (!hasScore(p)) {
    return (
      <div className="rounded-3xl bg-accent px-6 py-6">
        <p className="text-base leading-snug font-semibold">{g(p, "Nuova", "Nuovo")} su INDI</p>
        <p className="mt-1.5 max-w-[52ch] text-sm leading-normal text-pretty text-muted-foreground tabular-nums">
          Il punteggio compare dalla {MIN_REVIEWS_FOR_SCORE}ª recensione. Finora {p.name} ha incontrato {count}{" "}
          {count === 1 ? "viaggiatore" : "viaggiatori"}: ecco cosa dicono.
        </p>
      </div>
    );
  }
  const avg = average(p);
  const max = Math.max(...Object.values(p.counts));
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
      <div className="shrink-0">
        <p className="text-5xl leading-none font-semibold tracking-[-0.03em] tabular-nums">{decimal(avg)}</p>
        <div className="mt-3">
          <Stars value={avg} size={18} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground tabular-nums">
          {count} recensioni di chi {g(p, "l’ha incontrata", "l’ha incontrato")}
        </p>
      </div>
      <dl className="grid flex-1 gap-1.5" aria-label="Distribuzione dei voti">
        {([5, 4, 3, 2, 1] as const).map((star) => (
          <div key={star} className="grid grid-cols-[1.75rem_minmax(0,1fr)_2.25rem] items-center gap-3 text-sm tabular-nums">
            <dt className="flex items-center gap-1 text-muted-foreground">
              {star}
              <Star aria-hidden="true" className="size-3 fill-current" strokeWidth={0} />
              <span className="sr-only">stelle</span>
            </dt>
            <span aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full bg-foreground" style={{ width: `${(p.counts[star] / max) * 100}%` }} />
            </span>
            <dd className="text-end text-muted-foreground">{p.counts[star]}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function ReviewCard({ p, review }: { p: Profile; review: Review }) {
  return (
    <article>
      <div className="flex items-start gap-3">
        <PersonAvatar name={review.author} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="text-base leading-snug font-semibold">
              {review.author} <span className="font-normal text-muted-foreground">· {review.from}</span>
            </p>
            <Stars value={review.rating} size={14} />
          </div>
          <p className="mt-1 flex items-start gap-1.5 text-sm leading-snug text-muted-foreground">
            <BadgeCheck aria-hidden="true" className="mt-px size-4 shrink-0 text-primary" />
            <span>
              Ha incontrato {p.name} · {review.what} · {review.month}
            </span>
          </p>
        </div>
      </div>
      <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-pretty">{review.text}</p>
      {review.reply ? (
        <div className="mt-4 max-w-[65ch] rounded-2xl bg-muted px-4 py-3.5">
          <p className="text-sm font-semibold">Risposta di {p.name}</p>
          <p className="mt-1 text-sm leading-relaxed text-pretty">{review.reply}</p>
        </div>
      ) : null}
    </article>
  );
}

export function ReviewList({ p, first }: { p: Profile; first: number }) {
  const [open, setOpen] = useState(false);
  if (!p.reviews.length) return null;
  const shown = open ? p.reviews : p.reviews.slice(0, first);
  return (
    <div>
      <ul className="divide-y divide-border">
        {shown.map((review) => (
          <li key={review.id} className="py-6">
            <ReviewCard p={p} review={review} />
          </li>
        ))}
      </ul>
      {p.reviews.length > first ? (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={quietButton}>
          {open ? "Mostra meno" : `Mostra altre ${p.reviews.length - first}`}
        </button>
      ) : null}
    </div>
  );
}

export function ExperienceList({ p, onAsk }: { p: Profile; onAsk: (id: string) => void }) {
  if (!p.experiences.length) {
    return (
      <div className="rounded-3xl bg-muted px-6 py-8">
        <p className="text-base leading-snug font-semibold text-balance">Ancora nessuna esperienza</p>
        <p className="mt-1.5 max-w-[52ch] text-sm leading-normal text-pretty text-muted-foreground">
          {p.name} non ha ancora presentato le persone di cui si fida. Per ora puoi passare del tempo con {g(p, "lei", "lui")}.
        </p>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {p.experiences.map((exp) => (
        <li key={exp.id}>
          <ExperienceCard exp={exp} onAsk={() => onAsk(exp.id)} />
        </li>
      ))}
    </ul>
  );
}

function ExperienceCard({ exp, onAsk }: { exp: Experience; onAsk: () => void }) {
  return (
    <article className="mil-card grid overflow-hidden rounded-3xl bg-card sm:grid-cols-[11rem_minmax(0,1fr)]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={exp.poster}
        alt=""
        width={352}
        height={264}
        className="aspect-[4/3] h-full w-full min-w-0 object-cover sm:aspect-auto"
      />
      <div className="min-w-0 p-5">
        <h3 className="text-lg leading-snug font-semibold tracking-[-0.01em] text-balance">{exp.title}</h3>
        <div className="mt-3 flex items-center gap-2.5">
          <PersonAvatar name={exp.host} size={32} />
          <p className="min-w-0 text-sm leading-snug">
            <span className="font-semibold">{exp.host}</span>, {exp.hostRole}
          </p>
        </div>
        <p className="mt-2 text-sm leading-normal text-pretty text-muted-foreground">{exp.relation}</p>
        <p className="mt-3 text-base leading-relaxed text-pretty">{exp.text}</p>
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-4 shrink-0" />
            {exp.length}
          </li>
          <li className="flex items-center gap-1.5">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {exp.where}
          </li>
          <li className="flex items-center gap-1.5">
            <Users aria-hidden="true" className="size-4 shrink-0" />
            {exp.group}
          </li>
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-base font-semibold tabular-nums">
            {exp.price === null ? "Gratis" : `${exp.price}\u00a0€ a persona`}
          </span>
          <button type="button" onClick={onAsk} className={quietButton}>
            Chiedi di questa esperienza
          </button>
        </div>
      </div>
    </article>
  );
}

export function useLevel(p: Profile) {
  return useState<LevelId>(LEVELS.find((level) => p.levels[level.id])?.id ?? "tranquillo");
}

function Dots({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {[1, 2, 3].map((i) => (
        <span key={i} className={cn("size-1 rounded-full bg-current", i > n && "opacity-25")} />
      ))}
    </span>
  );
}

export function LevelSwitch({ p, value, onChange }: { p: Profile; value: LevelId; onChange: (value: LevelId) => void }) {
  return (
    <fieldset>
      <legend className="sr-only">Quanto vuoi spingerti?</legend>
      <div className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
        {LEVELS.map((level) => {
          const missing = !p.levels[level.id];
          return (
            <label
              key={level.id}
              className={cn(
                "mil-seg flex h-12 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-full text-sm font-semibold select-none has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground",
                missing && "text-muted-foreground",
              )}
            >
              <input
                type="radio"
                name={`level-${p.id}`}
                value={level.id}
                checked={value === level.id}
                onChange={() => onChange(level.id)}
                className="sr-only"
              />
              <span>
                {level.label}
                {missing ? <span className="sr-only">, non ancora disponibile</span> : null}
              </span>
              <Dots n={level.dots} />
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function LevelPanel({ p, level }: { p: Profile; level: LevelId }) {
  const data = p.levels[level];
  const label = LEVELS.find((item) => item.id === level)!.label;
  if (!data) {
    const ready = LEVELS.filter((item) => p.levels[item.id]).map((item) => item.label);
    return (
      <div className="rounded-3xl bg-muted px-6 py-8">
        <p className="text-base leading-snug font-semibold text-balance">
          {p.name} non ha ancora preparato il percorso {label}
        </p>
        <p className="mt-1.5 max-w-[52ch] text-sm leading-normal text-pretty text-muted-foreground">
          Per ora ci sono {ready.join(" e ")}. Se cerchi qualcosa di più spinto, chiedi{g(p, "le", "gli")} di passare del tempo
          insieme: le idee migliori vengono così.
        </p>
        <a href="#prenota" className={cn(primaryButton, "mt-5")}>
          Chiedi a {p.name}
        </a>
      </div>
    );
  }
  return (
    <div>
      <p className="text-base leading-normal text-pretty">{data.line}</p>
      <p className="mt-2 text-sm text-muted-foreground tabular-nums">
        {data.stops.length} tappe · {data.length} ·{" "}
        {data.done ? `${data.done} viaggiatori l’hanno fatto` : "Nessuno l’ha ancora fatto"}
      </p>
      <ol className="mt-6">
        {data.stops.map((stop, index) => (
          <li key={`${stop.id}-${index}`} className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-4 pb-7 last:pb-0">
            {index < data.stops.length - 1 ? (
              <span aria-hidden="true" className="absolute top-10 bottom-2 left-4 w-px bg-border" />
            ) : null}
            <span className="grid size-8 place-items-center rounded-full bg-foreground text-sm font-semibold text-background tabular-nums">
              {index + 1}
            </span>
            <div className="min-w-0 pt-1">
              <span className={eyebrow}>{stop.when}</span>
              <p className="mt-1 text-base leading-snug font-semibold text-pretty break-words">{stop.name}</p>
              <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">“{stop.note}”</p>
              {stop.heads ? (
                <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-accent px-3 py-2.5 text-sm leading-snug text-pretty">
                  <Info aria-hidden="true" className="mt-px size-4 shrink-0" />
                  <span>
                    <span className="font-semibold">Da sapere:</span> {stop.heads}
                  </span>
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-7 text-sm leading-normal text-pretty text-muted-foreground">
        Lo fai da solo, con le note di {p.name}.{" "}
        <a href="#prenota" className={textLink}>
          Se {g(p, "la", "lo")} vuoi con te, chiedi{g(p, "le", "gli")} del tempo.
        </a>
      </p>
    </div>
  );
}

export function IntroMedia({ p, className }: { p: Profile; className?: string }) {
  if (p.photo) {
    return (
      <div className={cn("relative overflow-hidden rounded-3xl bg-muted", className)}>
        <Image
          src={p.photo}
          alt={p.name}
          fill
          sizes="(min-width: 768px) 25rem, 100vw"
          preload
          className="object-cover object-[center_30%]"
        />
        <span className="pointer-events-none absolute inset-0 rounded-3xl outline outline-1 -outline-offset-1 outline-black/10" />
      </div>
    );
  }
  const video = p.videos[0];
  if (!video) {
    return (
      <div
        className={cn("flex flex-col justify-between rounded-3xl p-7", className)}
        style={{ background: `oklch(0.9 0.05 ${p.hue})`, color: `oklch(0.3 0.08 ${p.hue})` }}
      >
        <span aria-hidden="true" className="text-[7rem] leading-none font-semibold tracking-[-0.04em] select-none">
          {p.name[0]}
        </span>
        <p className="text-sm leading-normal text-pretty">Nessun video, per ora. {p.name} si racconta a parole qui accanto.</p>
      </div>
    );
  }
  return <PlayableVideo video={video} label={`${p.name} a ${video.place.name}`} className={className} large />;
}

export function railVideos(p: Profile) {
  return p.photo ? p.videos : p.videos.slice(1);
}

export function VideoRail({ p }: { p: Profile }) {
  const videos = railVideos(p);
  if (!videos.length) return null;
  return (
    <ul aria-label={`Video di ${p.name}`} className="mil-rail -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-3">
      {videos.map((video) => (
        <li key={video.id} className="shrink-0 snap-start">
          <PlayableVideo video={video} label={video.place.name} className="aspect-[9/16] w-[9.5rem]" />
        </li>
      ))}
    </ul>
  );
}

function PlayableVideo({ video, label, className, large }: { video: Video; label: string; className?: string; large?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (playing) el.play().catch(() => setPlaying(false));
    else el.pause();
  }, [playing]);

  return (
    <button
      type="button"
      aria-pressed={playing}
      aria-label={`${playing ? "Ferma" : "Guarda"} il video: ${label}`}
      onClick={() => setPlaying(!playing)}
      className={cn("mil-press relative block w-full cursor-pointer overflow-hidden rounded-3xl bg-muted text-start select-none", className)}
    >
      <video
        ref={ref}
        src={video.src}
        poster={video.poster}
        muted
        playsInline
        preload="none"
        onEnded={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span className="pointer-events-none absolute inset-0 rounded-3xl outline outline-1 -outline-offset-1 outline-black/10" />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 to-transparent" />
      <span
        className={cn(
          "pointer-events-none absolute top-3 right-3 grid place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm",
          large ? "size-11" : "size-8",
        )}
      >
        {playing ? (
          <Pause aria-hidden="true" className={cn("fill-current", large ? "size-4" : "size-3.5")} strokeWidth={0} />
        ) : (
          <Play aria-hidden="true" className={cn("ml-0.5 fill-current", large ? "size-4" : "size-3.5")} strokeWidth={0} />
        )}
      </span>
      <span
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 line-clamp-2 leading-snug font-semibold text-pretty text-white",
          large ? "px-5 pb-5 text-base" : "px-3 pb-3 text-sm",
        )}
      >
        {label}
      </span>
    </button>
  );
}
