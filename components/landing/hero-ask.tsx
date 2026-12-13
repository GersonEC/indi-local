"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { cn } from "cn";
import { saveLead } from "@/lib/leads";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OFFER = "Lascia la mail per il 30% di sconto sul tuo prossimo viaggio con un local";
const HINT = "";

const CARD = "lp-glass flex w-full min-w-0 flex-col items-start gap-4 rounded-3xl p-5 md:w-[26rem]";
const PRIMARY =
  "lp-press lp-primary inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary pr-4 pl-5 text-base font-semibold whitespace-nowrap text-primary-foreground select-none";
const GHOST =
  "lp-press lp-ghost inline-flex h-12 shrink-0 items-center justify-center rounded-full px-5 text-base font-semibold whitespace-nowrap text-white select-none disabled:opacity-60";
const FIELD =
  "h-12 w-full min-w-0 rounded-full bg-white/10 px-5 text-base text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.25)] placeholder:text-white/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto sm:flex-1";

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
      <div className={cn(CARD, "lp-rise")}>
        <div className="flex min-w-0 items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="size-[18px]" strokeWidth={2.5} />
          </span>
          <div className="flex min-w-0 flex-col gap-1 pt-1">
            <p role="status" className="text-lg leading-tight font-semibold tracking-[-0.01em] text-balance text-white">
              Lo sconto è tuo.
            </p>
            <p className="text-[15px] leading-snug text-pretty text-white/90">
              Il 30% sul prossimo viaggio con un local resta legato a{" "}
              <span className="font-semibold text-white [overflow-wrap:anywhere]">{saved}</span>.
            </p>
          </div>
        </div>
        <Link href="/onboarding" className={PRIMARY}>
          Pianifica itinerario
          <ArrowRight aria-hidden="true" className="size-[18px]" />
        </Link>
      </div>
    );
  }

  const busy = status === "submitting";

  return (
    <div className={CARD}>
      <Link href="/onboarding" className={PRIMARY}>
        <strong className="text-lg font-semibold">Pianifica itinerario</strong>
        <ArrowRight aria-hidden="true" className="size-[20px]" />
      </Link>
      <div className="flex w-full items-center gap-3 text-[13px] font-semibold text-white/60">
        <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
        oppure
        <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
      </div>
      <form noValidate onSubmit={onSubmit} className="flex w-full min-w-0 flex-col gap-2">
        <label htmlFor="hero-email" className="text-[15px] leading-snug font-semibold text-pretty text-white">
          {OFFER}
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
            className={cn(FIELD, shown && "shadow-[inset_0_0_0_2px_oklch(0.72_0.16_25)]")}
          />
          <button type="submit" className={GHOST} disabled={busy}>
            <span className="grid">
              <span className={busy ? "invisible col-start-1 row-start-1" : "col-start-1 row-start-1"} aria-hidden={busy || undefined}>
                Submit
              </span>
              <span className={busy ? "col-start-1 row-start-1" : "invisible col-start-1 row-start-1"} aria-hidden={!busy || undefined}>
                Invio…
              </span>
            </span>
          </button>
        </div>
        <p id="hero-email-msg" className="text-sm leading-snug text-pretty text-white/70">
          {shown ? <span className="font-semibold text-white">{shown}</span> : HINT}
        </p>
      </form>
    </div>
  );
}
