import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, MapPin, Plus } from "lucide-react";
import { cities } from "@/components/cities/cities";
import { Stamp } from "@/components/cities/stamp";
import { Ticket } from "@/components/cities/ticket";
import { Avatar } from "@/components/milano/local-panel";
import { creators } from "@/components/milano/milano";
import { Marquee } from "./marquee";
import "./landing.css";

type Colors = { tint: string; ink: string };

const TRIP: Colors = { tint: "oklch(0.87 0.16 92)", ink: "oklch(0.36 0.14 358)" };
const LOCAL: Colors = { tint: "oklch(0.87 0.15 122)", ink: "oklch(0.3 0.07 125)" };

const BUTTON = "inline-flex h-12 items-center justify-center gap-2 rounded-full pr-5 pl-6 text-base font-semibold whitespace-nowrap select-none";
const PRIMARY = `lp-press lp-primary bg-primary text-primary-foreground ${BUTTON}`;
const GHOST = `lp-press lp-ghost text-white ${BUTTON}`;

const PROBLEMS = [
  {
    n: "01",
    title: "Consigli pagati",
    pain: "Cento reel, mille creator, metà sponsorizzati. Dopo una sera di ricerche hai più dubbi di prima.",
    fix: "Ti raccontano la città persone che ci vivono. Nessuno è pagato per consigliarti un posto.",
    tint: "oklch(0.74 0.15 38)",
    ink: "oklch(0.27 0.07 38)",
  },
  {
    n: "02",
    title: "Dieci app per un viaggio",
    pain: "Una per le guide, una per le recensioni, una per prenotare e un profilo Instagram per tutto il resto.",
    fix: "Video, percorso, local e prenotazione stanno nello stesso posto.",
    tint: "oklch(0.74 0.1 200)",
    ink: "oklch(0.26 0.05 205)",
  },
  {
    n: "03",
    title: "Di chi ti fidi?",
    pain: "Affidarsi a uno sconosciuto che nessuno ha mai incontrato è un salto nel vuoto.",
    fix: "Ogni local è verificato, e lo recensisce solo chi l’ha incontrato davvero.",
    tint: "oklch(0.84 0.09 352)",
    ink: "oklch(0.33 0.11 355)",
  },
];

const POSTERS = ["i-mirador", "gogol-company", "le-presine-volanti"];
const TILTS = ["-6deg", "2deg", "7deg"];
const PICKS = ["Gogol & Company", "I Mirador", "Terrazza Belvedere di Palazzo Regione Lombardia"];

function order(i: number) {
  return { "--i": i } as CSSProperties;
}

function inkVars(colors: Colors) {
  return { "--ink": colors.ink, "--tint": colors.tint } as CSSProperties;
}

export function Landing() {
  const [first, ...rest] = [...cities].sort((a, b) => Number(b.live) - Number(a.live));
  return (
    <main className="flex flex-1 flex-col">
      <section className="relative isolate flex min-h-[max(34rem,min(53rem,100dvh))] flex-col justify-end overflow-hidden bg-[oklch(0.25_0.024_77)] text-white">
        <Image
          src="/cities/firenze.webp"
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="100vw"
          className="-z-20 object-cover"
          style={{ objectPosition: "45% 35%" }}
        />
        <div aria-hidden="true" className="lp-scrim absolute inset-0 -z-10" />

        <div className="lp-land absolute top-6 right-5 md:top-10 md:right-10" style={{ color: TRIP.tint }}>
          <Stamp id="lp-hero-stamp" words="vivi local · non da turista ·" className="size-28 rotate-[-12deg] md:size-40" />
        </div>

        <div className="mx-auto w-full max-w-[72rem] px-5 pt-40 pb-10 md:pb-14">
          <span
            className="lp-rise inline-flex items-center gap-2 rounded-full bg-black/35 py-1.5 pr-3.5 pl-2.5 text-[13px] font-semibold backdrop-blur-sm"
            style={order(0)}
          >
            <span aria-hidden="true" className="size-2 rounded-full" style={{ background: LOCAL.tint }} />
            L’app per viaggiare con chi ci vive
          </span>
          <h1
            className="lp-rise mt-5 text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-6xl md:text-7xl lg:text-[5.5rem]"
            style={order(1)}
          >
            <span className="block text-balance">Non viaggiare da turista.</span>
            <span className="block text-balance" style={{ color: TRIP.tint }}>
              Viaggia con un local.
            </span>
          </h1>
          <div className="lp-rise mt-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between" style={order(2)}>
            <p className="max-w-[40ch] text-lg leading-snug text-pretty text-white/85">
              Il mondo è pieno di posti da vedere. Sono le persone che ci vivono a renderli tuoi.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/onboarding" className={PRIMARY}>
                Inizia a esplorare
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
              <Link href="/onboarding" className={GHOST}>
                Diventa un local
              </Link>
            </div>
          </div>
          <div className="lp-rise mt-10 flex items-center justify-between gap-4 text-[13px] font-semibold text-white/75" style={order(3)}>
            <a
              href="#problema"
              className="inline-flex items-center gap-2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span className="grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_rgb(255_255_255/0.4)]">
                <ArrowDown aria-hidden="true" className="size-4" />
              </span>
              Scopri come funziona
            </a>
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-3.5" />
              Firenze, in arrivo su INDI
            </span>
          </div>
        </div>
      </section>

      <Marquee />

      <section id="problema">
        <div className="mx-auto w-full max-w-[72rem] px-5 py-20 md:py-28">
          <Eyebrow>Il problema</Eyebrow>
          <h2 className="mt-3 max-w-[18ch] text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">
            Organizzare un viaggio vero è diventato un lavoro.
          </h2>
          <ul className="mt-12 grid gap-5 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <li key={p.n} className="flex flex-col rounded-[1.75rem] p-6 md:p-7" style={{ background: p.tint, color: p.ink }}>
                <span className="text-[13px] font-semibold tracking-[0.08em] tabular-nums">{p.n}</span>
                <h3 className="mt-6 text-2xl leading-tight font-semibold tracking-[-0.01em] text-balance">{p.title}</h3>
                <p className="mt-3 text-base leading-relaxed text-pretty opacity-85">{p.pain}</p>
                <span aria-hidden="true" className="mt-6 block border-t-2 border-dashed border-current opacity-35" />
                <p className="mt-5 text-base leading-relaxed font-medium text-pretty">
                  <span
                    className="mr-1.5 rounded-full px-2 py-0.5 text-xs font-semibold tracking-[0.04em] uppercase"
                    style={{ background: p.ink, color: p.tint }}
                  >
                    Su INDI
                  </span>
                  {p.fix}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-card">
        <div className="mx-auto w-full max-w-[72rem] px-5 py-20 md:py-28">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <Eyebrow>Come funziona</Eyebrow>
              <h2 className="mt-3 max-w-[16ch] text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">
                Dal video al viaggio, in quattro passi.
              </h2>
            </div>
            <p className="max-w-[36ch] text-base leading-relaxed text-pretty text-muted-foreground">
              Nessuna guida da sfogliare. Guardi, scegli, e il percorso lo costruiamo con te.
            </p>
          </div>

          <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Step n={1} title="Guarda" text="Dicci cosa ti piace e guarda i video dei local-creator: posti veri, raccontati da chi li frequenta.">
              <div className="relative h-full">
                {POSTERS.map((id, i) => (
                  <span
                    key={id}
                    className="absolute top-1/2 h-36 w-20 overflow-hidden rounded-xl shadow-[0_6px_16px_-6px_rgb(0_0_0/0.4)] outline outline-1 -outline-offset-1 outline-black/10"
                    style={{ left: `calc(50% - 2.5rem + ${(i - 1) * 4.25}rem)`, rotate: TILTS[i], translate: "0 -50%" }}
                  >
                    <Image src={`/milano/posters/${id}.jpg`} alt="" fill sizes="80px" className="object-cover" />
                  </span>
                ))}
              </div>
            </Step>
            <Step n={2} title="Scegli" text="Salva i video che ti fanno venire voglia di partire. Ogni video è un posto sulla mappa.">
              <ul className="flex h-full flex-col justify-center gap-2 px-4">
                {PICKS.map((name, i) => (
                  <li key={name} className="flex min-w-0 items-center gap-2 rounded-full bg-background py-1.5 pr-3 pl-1.5 text-sm font-semibold">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs text-background tabular-nums">
                      {i + 1}
                    </span>
                    <span className="truncate" title={name}>
                      {name}
                    </span>
                  </li>
                ))}
                <li className="flex items-center gap-2 rounded-full border border-dashed border-border py-1.5 pr-3 pl-1.5 text-sm text-muted-foreground">
                  <span className="grid size-6 place-items-center rounded-full bg-muted">
                    <Plus aria-hidden="true" className="size-3.5" />
                  </span>
                  Aggiungi un posto
                </li>
              </ul>
            </Step>
            <Step n={3} title="Ricevi il percorso" text="Giorni, zona, meteo e i posti scelti: INDI li mette in ordine in una scheda fatta su di te.">
              <div className="grid h-full place-items-center">
                <div className="relative w-48 rotate-[-4deg] rounded-2xl px-5 py-4" style={{ background: TRIP.tint, color: TRIP.ink }}>
                  <span className="block text-[11px] font-semibold tracking-[0.08em] whitespace-nowrap uppercase">Percorso · 2 giorni</span>
                  <span className="mt-1 block text-3xl font-semibold tracking-[-0.03em] tabular-nums">9,90&nbsp;€</span>
                  <span className="mt-1 block text-xs font-medium opacity-80">Una volta, è tuo per sempre</span>
                  <span aria-hidden="true" className="absolute top-1/2 -left-2.5 size-5 -translate-y-1/2 rounded-full bg-muted" />
                  <span aria-hidden="true" className="absolute top-1/2 -right-2.5 size-5 -translate-y-1/2 rounded-full bg-muted" />
                </div>
              </div>
            </Step>
            <Step n={4} title="Vivilo con un local" text="Seguilo da solo, oppure con uno dei local-creator, al prezzo che decidete insieme.">
              <div className="flex h-full items-center justify-center">
                <span className="flex -space-x-4">
                  {creators.map((c) => (
                    <span key={c.id} className="rounded-full ring-4 ring-muted">
                      <Avatar local={c} size={56} />
                    </span>
                  ))}
                </span>
              </div>
            </Step>
          </ol>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-[72rem] px-5 py-20 md:py-28">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <Eyebrow>Le città</Eyebrow>
              <h2 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">Dove si va?</h2>
            </div>
            <Link href="/cities" className="lp-link inline-flex items-center gap-1.5 self-start text-base font-semibold md:self-auto">
              Tutte le città
              <ArrowUpRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          <div className="mt-10">
            <Ticket city={first} featured />
          </div>
          <ul className="mt-5 grid gap-5 lg:grid-cols-2">
            {rest.slice(0, 4).map((city) => (
              <li key={city.slug}>
                <Ticket city={city} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="grid md:grid-cols-2">
        <Side
          id="trip"
          eyebrow="01 · Viaggi"
          title="Il mondo è più bello se non lo giri da solo."
          text="Parti da solo, in coppia o in gruppo. Prima di partire chiedi al tuo local cosa mettere in valigia; quando arrivi, ti aspetta qualcuno."
          cta="Pianifica un viaggio"
          colors={TRIP}
          stamp="in viaggio · vivi local · indi ·"
        />
        <Side
          id="local"
          eyebrow="02 · Vivi in una città"
          title="La tua città. Il loro prossimo viaggio."
          text="Diventa local-creator: racconta i tuoi posti in video, crea pacchetti di esperienze e guadagna accompagnando chi arriva."
          cta="Diventa un local"
          colors={LOCAL}
          stamp="local · la tua città · indi ·"
        />
      </section>

      <section className="bg-foreground text-background">
        <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-8 px-5 py-20 md:flex-row md:items-end md:justify-between md:py-24">
          <div>
            <h2 className="max-w-[16ch] text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">
              Oggi viaggi. Domani, il local sei tu.
            </h2>
            <p className="mt-4 max-w-[44ch] text-lg leading-snug text-pretty text-background/75">
              Su INDI chi viaggia e chi ospita sono le stesse persone. Il legame resta anche dopo il viaggio.
            </p>
          </div>
          <Link href="/onboarding" className={PRIMARY}>
            Inizia ora, è gratis
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-6 px-5 pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Image src="/INDI-logo-lockup.png" alt="INDI" width={1678} height={359} sizes="150px" className="h-8 w-auto" />
            <p className="mt-3 max-w-[36ch] text-sm leading-relaxed text-pretty text-muted-foreground">
              Live local, connect global. Un prototipo fatto a Milano, con chi ci vive.
            </p>
          </div>
          <nav aria-label="Link utili" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <Link href="/cities" className="lp-link">
              Le città
            </Link>
            <Link href="/cities/milano" className="lp-link">
              I locals di Milano
            </Link>
            <Link href="/onboarding" className="lp-link">
              Crea il tuo profilo
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="block text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{children}</span>;
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col">
      <div className="h-52 overflow-hidden rounded-[1.5rem] bg-muted">{children}</div>
      <div className="mt-5 flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background tabular-nums">
          {n}
        </span>
        <h3 className="text-xl leading-tight font-semibold tracking-[-0.01em]">{title}</h3>
      </div>
      <p className="mt-2 text-base leading-relaxed text-pretty text-muted-foreground">{text}</p>
    </li>
  );
}

function Side({
  id,
  eyebrow,
  title,
  text,
  cta,
  colors,
  stamp,
}: {
  id: string;
  eyebrow: string;
  title: string;
  text: string;
  cta: string;
  colors: Colors;
  stamp: string;
}) {
  return (
    <div className="relative overflow-hidden px-5 py-16 md:px-10 md:py-24 lg:px-16" style={{ background: colors.tint, color: colors.ink }}>
      <Stamp id={`lp-side-${id}`} words={stamp} className="absolute -right-6 -bottom-6 size-44 rotate-[-12deg] opacity-25 md:size-56" />
      <div className="relative max-w-[30rem]">
        <span className="block text-[11px] font-semibold tracking-[0.08em] uppercase opacity-80">{eyebrow}</span>
        <h2 className="mt-3 text-3xl leading-[1.1] font-semibold tracking-[-0.025em] text-balance md:text-5xl md:leading-[1.05]">{title}</h2>
        <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-pretty opacity-85">{text}</p>
        <Link href="/onboarding" className={`lp-ink mt-8 ${BUTTON}`} style={inkVars(colors)}>
          {cta}
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}
