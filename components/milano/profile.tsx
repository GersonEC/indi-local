"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { format, startOfToday } from "date-fns";
import { BadgeCheck, CalendarIcon, ChevronLeft } from "lucide-react";
import { it } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { cityData, cityHref } from "./city-data";
import { LEVELS, fromPrice, g, languageList, timeOptions, type Profile } from "./profiles";
import {
  ExperienceList,
  FeaturedQuote,
  IntroMedia,
  LevelPanel,
  LevelSwitch,
  ReviewList,
  ReviewSummary,
  ScoreInline,
  SectionTitle,
  VerifiedInline,
  VideoRail,
  eyebrow,
  primaryButton,
  quietButton,
  railVideos,
  useLevel,
} from "./profile-parts";
import "./milano.css";

export function LocalProfile({ p }: { p: Profile }) {
  const options = timeOptions(p);
  const [choice, setChoice] = useState(options[0]?.id ?? "");
  const [level, setLevel] = useLevel(p);
  const cityName = cityData(p.city)?.name ?? "";
  const hasLevels = LEVELS.some((item) => p.levels[item.id]);
  const hasQuote = Boolean(p.secret) || p.reviews.some((review) => review.featured);

  function ask(id: string) {
    setChoice(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("prenota")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  return (
    <div className="mx-auto w-full max-w-[72rem] px-5 pt-4 pb-32 md:pb-20">
      <Link
        href={cityHref(p.city)}
        className="mil-press -ml-2 inline-flex h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-medium text-muted-foreground"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />I locals di {cityName}
      </Link>

      <section className="mil-in mt-4 grid gap-8 md:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] md:items-end md:gap-14">
        <IntroMedia p={p} className="aspect-[4/5] w-full" />
        <div className="min-w-0 md:pb-2">
          <span className={eyebrow}>
            {cityName} · {p.area}
            {p.role ? ` · ${p.role}` : null}
            {p.years ? ` · qui da ${p.years} anni` : null}
          </span>
          <h1 className="mt-3 text-5xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance break-words">{p.name}</h1>
          <p className="mt-2 text-lg leading-snug text-muted-foreground">«{p.theme}»</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
            <ScoreInline p={p} />
            <VerifiedInline p={p} />
            <span className="text-sm">Parla {languageList(p.languages)}</span>
          </div>
          <p className="mt-6 max-w-[60ch] text-base leading-relaxed text-pretty">{p.bio}</p>
          {hasQuote ? (
            <div className="mt-8 max-w-[60ch]">
              <FeaturedQuote p={p} />
            </div>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#prenota" className={primaryButton}>
              Passa del tempo con {p.name}
            </a>
            {hasLevels ? (
              <a href="#percorsi" className={quietButton}>
                I suoi percorsi
              </a>
            ) : null}
          </div>
        </div>
      </section>

      <div className="mt-20 grid gap-14 md:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-16">
          <section aria-labelledby="esperienze" className="scroll-mt-28">
            <SectionTitle id="esperienze">Con le persone di cui si fida</SectionTitle>
            <p className="mt-1.5 max-w-[60ch] text-sm leading-normal text-pretty text-muted-foreground">
              Artigiani, cuochi e amici che {p.name} conosce da anni. Ci vai con {g(p, "lei", "lui")}, o da solo con la sua parola.
            </p>
            <div className="mt-6">
              <ExperienceList p={p} onAsk={ask} />
            </div>
          </section>

          {hasLevels ? (
            <section id="percorsi" aria-labelledby="percorsi-title" className="scroll-mt-28">
              <SectionTitle id="percorsi-title">I percorsi di {p.name}</SectionTitle>
              <p className="mt-1.5 max-w-[60ch] text-sm leading-normal text-pretty text-muted-foreground">
                Tre modi di girare la sua {cityName}, da tranquillo a selvaggio.
              </p>
              <div className="mt-6 max-w-[34rem]">
                <LevelSwitch p={p} value={level} onChange={setLevel} />
              </div>
              <div className="mt-8 max-w-[40rem]">
                <LevelPanel p={p} level={level} />
              </div>
            </section>
          ) : null}

          <section aria-labelledby="recensioni" className="scroll-mt-28">
            <SectionTitle id="recensioni">Chi {g(p, "l’ha incontrata", "l’ha incontrato")}</SectionTitle>
            <div className="mt-6">
              <ReviewSummary p={p} />
            </div>
            <div className={cn(p.reviews.length && "mt-4")}>
              <ReviewList p={p} first={4} />
            </div>
          </section>

          {railVideos(p).length ? (
            <section aria-labelledby="video">
              <SectionTitle id="video">Nei suoi posti</SectionTitle>
              <div className="mt-6">
                <VideoRail p={p} />
              </div>
            </section>
          ) : null}
        </div>

        <aside className="md:sticky md:top-28 md:self-start">
          <BookingPanel p={p} options={options} choice={choice} onChoose={setChoice} />
        </aside>
      </div>

      <MobileBar p={p} />
    </div>
  );
}

function BookingPanel({
  p,
  options,
  choice,
  onChoose,
}: {
  p: Profile;
  options: ReturnType<typeof timeOptions>;
  choice: string;
  onChoose: (id: string) => void;
}) {
  const [date, setDate] = useState<Date>();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const sentRef = useRef<HTMLParagraphElement>(null);
  const chosen = options.find((option) => option.id === choice);

  useEffect(() => {
    if (sent) sentRef.current?.focus();
  }, [sent]);

  return (
    <section id="prenota" aria-labelledby="prenota-title" className="mil-card scroll-mt-28 rounded-3xl bg-card p-5">
      <h2 id="prenota-title" className="text-lg leading-snug font-semibold tracking-[-0.01em] text-balance">
        Passa del tempo con {p.name}
      </h2>
      <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">
        {p.availability} · parla {languageList(p.languages)}
      </p>
      {sent ? (
        <div className="mt-5 rounded-2xl bg-muted px-4 py-4">
          <p ref={sentRef} tabIndex={-1} className="text-base font-semibold outline-none">
            Richiesta inviata a {p.name}
          </p>
          <p className="mt-1 text-sm leading-normal text-pretty text-muted-foreground">
            {chosen?.title}, {date ? format(date, "EEEE d MMMM", { locale: it }) : null}.{" "}
            {p.responds ? `Di solito risponde ${p.responds}.` : "Ti avvisiamo appena risponde."} Non paghi niente finché non conferma.
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setDate(undefined);
            }}
            className="mil-press mt-4 inline-flex h-11 items-center justify-center rounded-full bg-background px-5 text-sm font-semibold text-foreground select-none"
          >
            Annulla la richiesta
          </button>
        </div>
      ) : (
        <form
          noValidate
          className="mt-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (!date) return setError("Scegli un giorno.");
            if (date < startOfToday()) return setError("Scegli un giorno da oggi in poi.");
            setError(null);
            setSent(true);
          }}
        >
          <fieldset>
            <legend className="text-sm font-semibold">Cosa vuoi fare</legend>
            <div className="mt-2 grid gap-2">
              {options.map((option) => (
                <label
                  key={option.id}
                  className="mil-option grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 rounded-2xl px-4 py-3 select-none has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
                >
                  <input
                    type="radio"
                    name={`time-${p.id}`}
                    value={option.id}
                    checked={choice === option.id}
                    onChange={() => onChoose(option.id)}
                    className="sr-only"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm leading-snug font-semibold text-pretty">{option.title}</span>
                    <span className="mt-0.5 block text-sm leading-snug opacity-70">{option.hint}</span>
                  </span>
                  <span className="text-sm font-semibold whitespace-nowrap tabular-nums">{option.price}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-4 block text-sm font-semibold" htmlFor="prenota-date">
            Quando
          </label>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                id="prenota-date"
                variant="outline"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "prenota-date-error" : undefined}
                className="mil-press mt-2 h-11 w-full justify-between rounded-xl bg-background px-3 text-base font-normal shadow-none hover:bg-background focus-visible:border-border focus-visible:ring-0 pointer-fine:text-sm"
              >
                {date ? (
                  <span className="first-letter:uppercase">{format(date, "EEEE d MMMM", { locale: it })}</span>
                ) : (
                  <span className="text-muted-foreground">Scegli un giorno</span>
                )}
                <CalendarIcon aria-hidden="true" className="text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                locale={it}
                className="mil-calendar [--cell-size:--spacing(11)] pointer-fine:[--cell-size:--spacing(10)]"
                selected={date}
                defaultMonth={date}
                startMonth={startOfToday()}
                disabled={{ before: startOfToday() }}
                onSelect={(day) => {
                  if (!day) return;
                  setDate(day);
                  setError(null);
                  setOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
          {error ? (
            <p id="prenota-date-error" className="mt-1.5 text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <button type="submit" className={cn(primaryButton, "mt-4 w-full")}>
            Chiedi a {p.name}
          </button>
          <p className="mt-2.5 text-center text-sm text-muted-foreground">Non paghi niente finché {p.name} non conferma.</p>
        </form>
      )}
      <p className="mt-5 flex items-start gap-2 border-t border-border pt-4 text-sm leading-snug text-pretty text-muted-foreground">
        <BadgeCheck aria-hidden="true" className="mt-px size-4 shrink-0 text-primary" />
        Solo chi incontra {p.name} tramite INDI può lasciar{g(p, "le", "gli")} una recensione.
      </p>
    </section>
  );
}

function MobileBar({ p }: { p: Profile }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const panel = document.getElementById("prenota");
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
          <p className="text-sm font-semibold tabular-nums">{fromPrice(p)}</p>
          <div className="mt-0.5">
            <ScoreInline p={p} />
          </div>
        </div>
        <a href="#prenota" className={primaryButton}>
          Chiedi a {p.name}
        </a>
      </div>
    </div>
  );
}
