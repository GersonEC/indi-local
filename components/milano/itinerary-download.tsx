"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveLead } from "@/lib/leads";
import { cn } from "@/lib/utils";
import type { CityData } from "./city-data";
import type { Itinerary } from "./itinerary";
import { downloadItineraryPdf, itineraryFileName, preloadItineraryPdf } from "./itinerary-pdf";
import { primaryButton, quietButton } from "./profile-parts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_KEY = "indi:email";

function check(value: string) {
  const email = value.trim();
  if (!email) return "Scrivi la tua email.";
  if (!EMAIL.test(email)) return "Questa email non torna. Controlla il punto e la chiocciola.";
  return null;
}

function rememberedEmail() {
  try {
    return window.localStorage.getItem(EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

type Props = { open: boolean; onClose: () => void; city: CityData; itinerary: Itinerary; summary: string };

/** Asks for an email before the itinerary is downloaded as a PDF. */
export function DownloadDialog({ open, onClose, ...rest }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      preloadItineraryPdf().catch(() => {});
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

  return (
    <dialog
      ref={dialog}
      aria-labelledby="itinerary-download-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="mil-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] border-0 bg-background p-0 text-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_60px_-12px_rgb(0_0_0/0.3)] backdrop:bg-black/40 print:hidden"
    >
      {open ? <DownloadBody {...rest} onClose={onClose} /> : null}
    </dialog>
  );
}

function DownloadBody({ city, itinerary, summary, onClose }: Omit<Props, "open">) {
  const live = useRef(true);
  const [email, setEmail] = useState(rememberedEmail);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "working" | "done">("idle");
  const close = useRef<HTMLButtonElement>(null);
  const count = itinerary.stops.length;

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useEffect(() => {
    if (status === "done") close.current?.focus();
  }, [status]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (status === "working") return;
    const problem = check(email);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStatus("working");
    const clean = email.trim();
    try {
      window.localStorage.setItem(EMAIL_KEY, clean);
    } catch {}
    // A failed save shouldn't cost the traveler the PDF.
    const saving = saveLead(clean).catch(() => null);
    try {
      await downloadItineraryPdf(city, itinerary, summary);
      await saving;
      if (live.current) setStatus("done");
    } catch {
      if (!live.current) return;
      setError("Non siamo riusciti a creare il PDF. Riprova.");
      setStatus("idle");
    }
  }

  if (status === "done") {
    return (
      <div className="flex flex-col gap-4 p-6">
        <h2 id="itinerary-download-title" className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance">
          Ecco il tuo itinerario
        </h2>
        <p role="status" className="text-base leading-normal text-pretty break-words text-muted-foreground">
          Lo trovi tra i download: {itineraryFileName(city)}.
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <button ref={close} type="button" onClick={onClose} className={cn(primaryButton, "h-12 w-full cursor-pointer text-base")}>
            Chiudi
          </button>
          <button
            type="button"
            onClick={() => downloadItineraryPdf(city, itinerary, summary).catch(() => {})}
            className={cn(quietButton, "h-12 w-full cursor-pointer text-base")}
          >
            Scaricalo di nuovo
          </button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4 p-6">
      <h2 id="itinerary-download-title" className="text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance">
        Scarica il tuo itinerario
      </h2>
      <p className="text-base leading-normal text-pretty text-muted-foreground">
        Lasciaci la tua email e ti scarichi il PDF con {count === 1 ? "la tua tappa" : `le tue ${count} tappe in ordine`} e i consigli dei locals.
      </p>
      <div>
        <Label htmlFor="itinerary-download-email" className="mb-2">
          Email
        </Label>
        <Input
          id="itinerary-download-email"
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="nome@esempio.it"
          value={email}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "itinerary-download-error" : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError(check(event.target.value));
          }}
          className="h-12 rounded-xl bg-card px-3.5 text-base shadow-none md:text-base"
        />
        {error ? (
          <p id="itinerary-download-error" role="alert" className="mt-2 text-sm leading-snug text-pretty text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <div className="mt-2 flex flex-col gap-2">
        <button type="submit" disabled={status === "working"} className={cn(primaryButton, "h-12 w-full cursor-pointer text-base disabled:opacity-60")}>
          {status === "working" ? "Preparo il PDF…" : "Scarica il PDF"}
        </button>
        <button type="button" onClick={onClose} className={cn(quietButton, "h-12 w-full cursor-pointer text-base")}>
          Annulla
        </button>
      </div>
    </form>
  );
}
