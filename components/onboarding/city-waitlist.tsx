"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveCityLead } from "@/lib/leads";
import type { Place } from "./city-search";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function check(value: string) {
  const email = value.trim();
  if (!email) return "Scrivi la tua email.";
  if (!EMAIL.test(email)) return "Questa email non torna. Controlla il punto e la chiocciola.";
  return null;
}

/** Thanks the traveler for a city INDI hasn't opened yet and takes an email to write when it does. */
export function CityWaitlist({
  place,
  open,
  onClose,
  onOtherCity,
}: {
  place: Place | null;
  open: boolean;
  onClose: () => void;
  onOtherCity: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      node.querySelector<HTMLInputElement>("input")?.focus();
    }
    if (!open && node.open) node.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  // Portalled: the step itself is a form, and forms can't nest.
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby="city-waitlist-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="onb-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] border-0 bg-background p-0 text-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_60px_-12px_rgb(0_0_0/0.3)] backdrop:bg-black/40"
    >
      {place && open ? <WaitlistBody key={place.id} place={place} onClose={onClose} onOtherCity={onOtherCity} /> : null}
    </dialog>,
    document.body,
  );
}

function WaitlistBody({ place, onClose, onOtherCity }: { place: Place; onClose: () => void; onOtherCity: () => void }) {
  const live = useRef(true);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [saved, setSaved] = useState("");
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useEffect(() => {
    if (status === "done") next.current?.focus();
  }, [status]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    // React bubbles portalled events to the step's form.
    event.stopPropagation();
    if (status === "submitting") return;
    const problem = check(email);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStatus("submitting");
    try {
      const result = await saveCityLead(email, { id: place.id, name: place.name, where: place.where });
      if (!live.current) return;
      if (!result.ok) {
        setError("Non siamo riusciti a salvare la mail. Riprova.");
        setStatus("idle");
        return;
      }
      setSaved(result.email);
      setStatus("done");
    } catch {
      if (!live.current) return;
      setError("Non siamo riusciti a salvare la mail. Riprova.");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="flex flex-col gap-4 p-6">
        <h2 id="city-waitlist-title" className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance">
          Ci sentiamo presto
        </h2>
        <p role="status" className="text-base leading-normal text-pretty break-words">
          Appena INDI apre a {place.name}, ti scriviamo a {saved}.
        </p>
        <div className="mt-2 flex flex-col gap-1">
          <Button
            ref={next}
            type="button"
            className="onb-press h-12 w-full rounded-full px-5 text-base"
            onClick={onOtherCity}
          >
            Scegli un’altra città
          </Button>
          <Button type="button" variant="ghost" className="onb-press h-11 text-sm font-medium" onClick={onClose}>
            Chiudi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4 p-6">
      <h2 id="city-waitlist-title" className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance">
        Grazie per averci detto dove vai
      </h2>
      <p className="text-base leading-normal text-pretty text-muted-foreground">
        {place.soon
          ? `${place.name} è in arrivo su INDI, ma non è ancora aperta: i locals non ci sono ancora.`
          : `A ${place.name} INDI non è ancora disponibile: non abbiamo locals da farti incontrare.`}{" "}
        Lasciaci la tua email e ti scriviamo appena apre.
      </p>
      <div>
        <Label htmlFor="city-waitlist-email" className="mb-2">
          Email
        </Label>
        <Input
          id="city-waitlist-email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nome@esempio.it"
          value={email}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "city-waitlist-error" : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(check(event.target.value));
          }}
          className="onb-field h-12 rounded-xl bg-card px-3.5 text-base shadow-none pointer-fine:text-base md:text-base"
        />
        {error ? (
          <p id="city-waitlist-error" role="alert" className="mt-2 text-sm leading-snug text-pretty text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <div className="mt-2 flex flex-col gap-1">
        <Button
          type="submit"
          disabled={status === "submitting"}
          className="onb-press h-12 w-full rounded-full px-5 text-base"
        >
          {status === "submitting" ? "Salvo…" : "Avvisami quando apre"}
        </Button>
        <Button type="button" variant="ghost" className="onb-press h-11 text-sm font-medium" onClick={onOtherCity}>
          Scegli un’altra città
        </Button>
      </div>
    </form>
  );
}
