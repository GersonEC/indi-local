"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format, parseISO, startOfToday } from "date-fns";
import { CalendarIcon, Check, ChevronLeft, Minus, Plus } from "lucide-react";
import { it } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { eyebrow, primaryButton, quietButton } from "@/components/milano/profile-parts";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import {
  ITINERARY_PRICE,
  TYPE_LABEL,
  destinationById,
  formatEuro,
  itineraryHref,
  localsOf,
  lookOf,
  priceLabel,
  profileHref,
  type Destination,
  type LocalProfile,
} from "./catalog";
import { usePlan } from "./itinerary-view";
import { EMAIL, parseOrder, readOrderRaw, saveOrder, type ItineraryOrder, type MeetingOrder } from "./orders";
import { LocalAvatar } from "./parts";
import "@/components/milano/milano.css";

const MAX_PEOPLE = 8;
const fieldClass = "h-12 w-full rounded-xl bg-background px-3.5 text-base shadow-none md:text-base";

function Shell({ back, backLabel, children }: { back: string; backLabel: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[34rem] px-5 pt-4 pb-20">
      <Link href={back} className="mil-press -ml-2 inline-flex h-11 items-center gap-1 rounded-full pr-4 pl-2 text-sm font-medium text-muted-foreground">
        <ChevronLeft aria-hidden="true" className="size-4" />
        {backLabel}
      </Link>
      <div className="mil-in mt-4">{children}</div>
    </div>
  );
}

function EmailField({ value, onChange, error, hint }: { value: string; onChange: (v: string) => void; error?: string; hint: string }) {
  return (
    <div>
      <Label htmlFor="checkout-email" className="mb-2">
        Email
      </Label>
      <Input
        id="checkout-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "checkout-email-error" : "checkout-email-hint"}
        className={fieldClass}
      />
      {error ? (
        <p id="checkout-email-error" className="mt-1.5 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : (
        <p id="checkout-email-hint" className="mt-1.5 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

function Total({ label, amount }: { label: string; amount: number }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-t border-border pt-4">
      <span className="text-base font-semibold">{label}</span>
      <span className="text-xl font-semibold tabular-nums">{formatEuro(amount)}</span>
    </div>
  );
}

export function ItineraryCheckout({ id }: { id: string }) {
  const destination = destinationById(id) as Destination;
  const router = useRouter();
  const { plan } = usePlan(destination);
  const look = lookOf(destination);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const stops = plan?.days.reduce((n, d) => n + d.stops.length, 0) ?? 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = email.trim();
    if (!EMAIL.test(clean)) return setError("Scrivi un’email valida, tipo nome@esempio.it.");
    setError(undefined);
    const order: ItineraryOrder = {
      kind: "itinerario",
      destinationId: destination.id,
      days: plan?.days.length ?? 0,
      stops,
      email: clean,
      amount: ITINERARY_PRICE,
    };
    saveOrder(order);
    track("itinerary_pay_clicked", destination.id, { amount: ITINERARY_PRICE, days: order.days, email: clean });
    router.push(`${itineraryHref(destination)}/grazie`);
  }

  return (
    <Shell back={itineraryHref(destination)} backLabel="Il tuo itinerario">
      <span className={eyebrow}>Checkout</span>
      <h1 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance">L’itinerario completo per {destination.name}</h1>
      <section aria-label="Cosa compri" className="mt-6 rounded-3xl p-5" style={{ background: look.tint, color: look.ink }}>
        <p className="text-base leading-snug font-semibold">
          {plan ? `${plan.days.length} ${plan.days.length === 1 ? "giorno" : "giorni"} · ${stops} tappe · ${plan.cities.join(", ")}` : destination.name}
        </p>
        <ul className="mt-3 grid gap-1.5 text-sm leading-snug">
          {["Le tappe in ordine, con gli orari", "Spostamenti e tempi tra le città", "Dove mangiare, giorno per giorno", "I local da contattare tappa per tappa"].map((item) => (
            <li key={item} className="flex items-start gap-2">
              <Check aria-hidden="true" className="mt-px size-4 shrink-0" />
              {item}
            </li>
          ))}
        </ul>
      </section>
      <form noValidate onSubmit={submit} className="mil-card mt-6 grid gap-5 rounded-3xl bg-card p-5">
        <EmailField value={email} onChange={setEmail} error={error} hint="Ti mandiamo qui l’itinerario." />
        <Total label="Totale" amount={ITINERARY_PRICE} />
        <button type="submit" className={cn(primaryButton, "h-12 w-full text-base")}>
          Paga {formatEuro(ITINERARY_PRICE)}
        </button>
      </form>
    </Shell>
  );
}

export function MeetingCheckout({ destinationId, localId }: { destinationId: string; localId: string }) {
  const destination = destinationById(destinationId) as Destination;
  const local = localsOf(destinationId).find((item) => item.id === localId) as LocalProfile;
  const router = useRouter();
  const perPerson = local.meetPrice.unit === "persona";
  const [date, setDate] = useState<Date>();
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState(2);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ date?: string; email?: string }>({});
  const amount = perPerson ? local.meetPrice.amount * people : local.meetPrice.amount;

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = email.trim();
    const next = {
      date: !date ? "Scegli un giorno." : date < startOfToday() ? "Scegli un giorno da oggi in poi." : undefined,
      email: EMAIL.test(clean) ? undefined : "Scrivi un’email valida, tipo nome@esempio.it.",
    };
    setErrors(next);
    if (next.date || next.email || !date) {
      document.getElementById(next.date ? "incontro-date" : "checkout-email")?.focus();
      return;
    }
    const order: MeetingOrder = {
      kind: "incontro",
      destinationId: destination.id,
      localId: local.id,
      date: format(date, "yyyy-MM-dd"),
      people,
      email: clean,
      amount,
    };
    saveOrder(order);
    track("meeting_pay_clicked", destination.id, { localId: local.id, amount, people, date: order.date, email: clean });
    router.push(`${profileHref(local)}/incontro/grazie`);
  }

  return (
    <Shell back={profileHref(local)} backLabel={`Il profilo di ${local.name}`}>
      <span className={eyebrow}>Organizza un incontro</span>
      <h1 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance">Incontra {local.name}</h1>
      <section aria-label="Con chi" className="mil-card mt-6 flex items-center gap-4 rounded-3xl bg-card p-5">
        <LocalAvatar local={local} size={56} />
        <div className="min-w-0">
          <p className="text-base leading-snug font-semibold">{local.name}</p>
          <p className="text-sm leading-snug text-muted-foreground">
            {TYPE_LABEL[local.type]} · {local.city} · {local.meetDuration}
          </p>
          <p className="mt-1 text-sm font-semibold tabular-nums">{priceLabel(local)}</p>
        </div>
      </section>
      <form noValidate onSubmit={submit} className="mil-card mt-6 grid gap-5 rounded-3xl bg-card p-5">
        <div>
          <Label htmlFor="incontro-date" className="mb-2">
            Quando
          </Label>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                id="incontro-date"
                variant="outline"
                aria-invalid={errors.date ? true : undefined}
                aria-describedby={errors.date ? "incontro-date-error" : undefined}
                className="mil-press h-12 w-full justify-between rounded-xl bg-background px-3.5 text-base font-normal shadow-none hover:bg-background focus-visible:border-border focus-visible:ring-0"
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
                  setErrors((e) => ({ ...e, date: undefined }));
                  setOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
          {errors.date ? (
            <p id="incontro-date-error" className="mt-1.5 text-sm font-medium text-destructive">
              {errors.date}
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Quante persone</legend>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              aria-label="Una persona in meno"
              disabled={people <= 1}
              onClick={() => setPeople((n) => Math.max(1, n - 1))}
              className="mil-press grid size-11 cursor-pointer place-items-center rounded-full bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="size-4" />
            </button>
            <output aria-live="polite" className="min-w-[6rem] text-center text-base font-semibold tabular-nums">
              {people} {people === 1 ? "persona" : "persone"}
            </output>
            <button
              type="button"
              aria-label="Una persona in più"
              disabled={people >= MAX_PEOPLE}
              onClick={() => setPeople((n) => Math.min(MAX_PEOPLE, n + 1))}
              className="mil-press grid size-11 cursor-pointer place-items-center rounded-full bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="size-4" />
            </button>
          </div>
          {!perPerson ? <p className="mt-1.5 text-sm text-muted-foreground">Il prezzo è per tutto il gruppo, fino a {MAX_PEOPLE} persone.</p> : null}
        </fieldset>

        <EmailField
          value={email}
          onChange={(v) => {
            setEmail(v);
            if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
          }}
          error={errors.email}
          hint={`Per metterti in contatto con ${local.name}.`}
        />

        <Total label={perPerson ? `Totale · ${people} × ${formatEuro(local.meetPrice.amount)}` : "Totale"} amount={amount} />
        <button type="submit" className={cn(primaryButton, "h-12 w-full text-base")}>
          Conferma e paga {formatEuro(amount)}
        </button>
      </form>
    </Shell>
  );
}

const noop = () => () => {};

/** The order saved at checkout in this tab, read after hydration. */
function useOrder<K extends "itinerario" | "incontro">(kind: K, id: string) {
  const raw = useSyncExternalStore(noop, () => readOrderRaw(kind, id), () => null);
  return useMemo(() => parseOrder(kind, raw), [kind, raw]);
}

function Thanks({ title, children, actions }: { title: string; children: ReactNode; actions: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="mx-auto w-full max-w-[34rem] px-5 pt-12 pb-20">
      <div className="mil-in">
        <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
          <Check aria-hidden="true" className="size-7" strokeWidth={2.5} />
        </span>
        <h1 ref={heading} tabIndex={-1} className="mt-6 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none">
          {title}
        </h1>
        <div className="mt-4 grid gap-3 text-base leading-relaxed text-pretty">{children}</div>
        <div className="mt-8 flex flex-wrap gap-3">{actions}</div>
      </div>
    </div>
  );
}

function NotCharged() {
  return (
    <p className="rounded-2xl bg-muted px-4 py-3 text-sm leading-normal text-muted-foreground">
      Il pagamento online non è ancora attivo: non ti è stato addebitato nulla e non ti chiederemo i dati della carta senza avvisarti.
    </p>
  );
}

export function ItineraryThanks({ id }: { id: string }) {
  const destination = destinationById(id) as Destination;
  const order = useOrder("itinerario", destination.id);
  return (
    <Thanks
      title="Grazie! Abbiamo ricevuto la tua richiesta"
      actions={
        <>
          <Link href={itineraryHref(destination)} className={primaryButton}>
            Torna all’itinerario
          </Link>
          <Link href={`/cities/${destination.id}`} className={quietButton}>
            I locals di {destination.name}
          </Link>
        </>
      }
    >
      <p>
        {order
          ? `Abbiamo segnato il tuo itinerario completo: ${order.days} ${order.days === 1 ? "giorno" : "giorni"} e ${order.stops} tappe. Ti scriviamo a ${order.email} appena è pronto da scaricare.`
          : "Abbiamo segnato il tuo itinerario completo. Ti scriviamo appena è pronto da scaricare."}
      </p>
      <NotCharged />
    </Thanks>
  );
}

export function MeetingThanks({ destinationId, localId }: { destinationId: string; localId: string }) {
  const destination = destinationById(destinationId) as Destination;
  const local = localsOf(destinationId).find((item) => item.id === localId) as LocalProfile;
  const order = useOrder("incontro", local.id);
  const when = order ? format(parseISO(order.date), "EEEE d MMMM", { locale: it }) : null;
  return (
    <Thanks
      title={`Grazie! Hai chiesto di incontrare ${local.name}`}
      actions={
        <>
          <Link href={profileHref(local)} className={primaryButton}>
            Torna al profilo di {local.name}
          </Link>
          <Link href={itineraryHref(destination)} className={quietButton}>
            Il tuo itinerario
          </Link>
        </>
      }
    >
      <p>
        {order && when
          ? `${when}, ${order.people} ${order.people === 1 ? "persona" : "persone"}, ${local.meetDuration} a ${local.city}. Ti scriviamo a ${order.email} per fissare l’incontro con ${local.name}.`
          : `Ti scriviamo per fissare l’incontro con ${local.name}.`}
      </p>
      <NotCharged />
    </Thanks>
  );
}
