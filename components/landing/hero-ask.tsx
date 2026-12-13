"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { cn } from "cn";
import { saveLead } from "@/lib/leads";
import { Button } from "../ui/button";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OFFER = "Inserisci la tua mail per 30% di sconto sul tuo prossimo viaggio con un local.";

const SUBMIT =
  "lp-press lp-primary inline-flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-primary px-5 text-base font-semibold whitespace-nowrap text-primary-foreground select-none disabled:opacity-60 sm:w-auto";
const GHOST =
  "lp-press lp-ghost inline-flex h-12 items-center justify-center rounded-full px-5 text-base font-semibold whitespace-nowrap text-white select-none";
const FIELD =
  "h-12 w-full min-w-0 rounded-full bg-white px-5 text-base text-foreground shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto sm:flex-1";

function check(value: string) {
  const email = value.trim();
  if (!email) return "Scrivi la tua email.";
  if (!EMAIL.test(email)) return "Questa email non torna. Controlla il punto e la chiocciola.";
  return null;
}

export function HeroAsk() {
  const inputRef = useRef<HTMLInputElement>(null);
  const live = useRef(true);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  function onChange(next: string) {
    setValue(next);
    if (show) setError(check(next));
  }

  function onBlur() {
    if (!value.trim()) return;
    setShow(true);
    setError(check(value));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const next = check(value);
    setShow(true);
    setError(next);
    if (next) {
      inputRef.current?.focus();
      return;
    }
    setStatus("submitting");
    try {
      const saved = await saveLead(value);
      if (!live.current) return;
      if (!saved.ok) {
        setShow(true);
        setError("Non siamo riusciti a salvare la mail. Riprova.");
        setStatus("idle");
        return;
      }
      setSaved(saved.email);
      setStatus("done");
    } catch {
      if (!live.current) return;
      setShow(true);
      setError("Non siamo riusciti a salvare la mail. Riprova.");
      setStatus("idle");
    }
  }

  const shown = show ? error : null;

  if (status === "done") {
    return (
      <div className="flex w-full min-w-0 flex-col items-start gap-3 md:w-[26rem]">
        <p role="status" className="text-base leading-snug font-semibold text-balance text-white">
          Lo sconto è tuo.
        </p>
        <p className="text-sm leading-relaxed text-pretty text-white/85 [overflow-wrap:anywhere]">
          Il 30% sul prossimo viaggio con un local resta legato a {saved}.
        </p>
        <Link href="/onboarding" className={GHOST}>
          Pianifica itinerario
        </Link>
      </div>
    );
  }

  const busy = status === "submitting";

  return (
    <form noValidate onSubmit={onSubmit} className="flex w-full min-w-0 flex-col items-start gap-3 md:w-[26rem]">
      <div className="flex w-full min-w-0 flex-col gap-2">
        <label htmlFor="hero-email" className="text-[13px] font-semibold text-white/85">
          Email
        </label>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row">
          <input
            ref={inputRef}
            id="hero-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            placeholder="nome@posta.it"
            value={value}
            disabled={busy}
            aria-invalid={shown ? true : undefined}
            aria-describedby="hero-email-msg"
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
            className={cn(FIELD, shown && "shadow-[inset_0_0_0_2px_oklch(0.55_0.16_25)]")}
          />
          <Button type="submit" className={SUBMIT} disabled={busy}>
            <span className="grid">
              <span className={busy ? "invisible col-start-1 row-start-1" : "col-start-1 row-start-1"} aria-hidden={busy || undefined}>
                Avvisami
              </span>
              <span className={busy ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"} aria-hidden={!busy || undefined}>
                Invio…
              </span>
            </span>
          </Button>
        </div>
        <p id="hero-email-msg" className="text-sm leading-snug text-pretty text-white/80">
          {shown ? <span className="font-semibold text-white">{shown}</span> : OFFER}
        </p>
      </div>
      <Link href="/onboarding" className={GHOST}>
        Pianifica itinerario
      </Link>
    </form>
  );
}
