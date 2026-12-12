"use client";

import { useEffect, useRef } from "react";
import { Sparkle } from "lucide-react";

const WORDS = ["Vivi local", "Meno influencer, più persone", "Viaggia con chi ci vive", "Un amico in ogni città", "Oggi viaggi, domani ospiti"];

export function Marquee() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => el.toggleAttribute("data-paused", !entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const row = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 items-center">
      {WORDS.map((word) => (
        <li key={word} className="flex items-center gap-6 pr-6 text-lg font-semibold tracking-[-0.01em] whitespace-nowrap md:text-xl">
          {word}
          <Sparkle aria-hidden="true" className="size-6 fill-current" strokeWidth={1} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden bg-primary py-3.5 text-primary-foreground select-none md:py-4">
      <div ref={ref} className="lp-marquee">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
