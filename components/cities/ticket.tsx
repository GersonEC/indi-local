import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { City } from "./cities";
import { Stamp } from "./stamp";
import "./cities.css";

export function Ticket({ city, featured = false }: { city: City; featured?: boolean }) {
  const body = (
    <>
      <div className="city-photo relative p-3">
        <div className="relative h-full overflow-hidden rounded-2xl" style={{ background: city.ink }}>
          {city.photo ? (
            <Image
              src={city.photo}
              alt=""
              fill
              sizes={featured ? "(min-width: 768px) 26rem, 100vw" : "(min-width: 1024px) 20rem, (min-width: 768px) 40vw, 100vw"}
              className="city-img object-cover"
              style={{ objectPosition: city.focus }}
            />
          ) : (
            <span
              aria-hidden="true"
              className="absolute -right-4 -bottom-10 text-[12rem] leading-none font-semibold tracking-[-0.06em] select-none"
              style={{ color: city.tint, opacity: 0.35 }}
            >
              {city.name[0]}
            </span>
          )}
          <span className="pointer-events-none absolute inset-0 rounded-2xl outline outline-1 -outline-offset-1 outline-black/10" />
          <span
            className={cn(
              "absolute top-3 left-3 rounded-full px-3.5 py-1.5 text-sm font-semibold",
              city.live ? "bg-[oklch(0.88_0.15_122)] text-[oklch(0.3_0.07_125)]" : "bg-white/90 text-[oklch(0.25_0.024_77)]",
            )}
          >
            {city.badge ?? (city.live ? "Aperta ora" : "In arrivo")}
          </span>
        </div>
      </div>

      <span aria-hidden="true" className="city-cut" style={{ borderColor: city.ink }} />

      <div className="relative flex min-w-0 flex-col justify-end p-6 pt-5 md:p-8">
        <Stamp
          id={`stamp-${city.slug}`}
          words={city.live ? `${city.name} · locals · indi ·` : `${city.name} · in arrivo ·`}
          className="city-stamp absolute top-4 right-4 size-24 md:top-5 md:right-5 md:size-28"
        />
        <span className="text-[13px] font-semibold tracking-[0.08em] uppercase tabular-nums">{city.kicker}</span>
        <h2
          className={cn(
            "mt-1 leading-[1.05] font-semibold tracking-[-0.03em] text-balance",
            featured ? "text-5xl md:text-6xl" : "text-4xl md:text-5xl",
          )}
        >
          {city.name}
        </h2>
        <div className="mt-3 flex items-end gap-4">
          <p className="min-w-0 flex-1 text-base leading-relaxed text-pretty opacity-85">{city.line.join(" · ")}</p>
          {city.live ? (
            <span
              aria-hidden="true"
              className="city-go grid size-12 shrink-0 place-items-center rounded-full"
              style={{ background: city.ink, color: city.tint }}
            >
              <ArrowUpRight className="size-5" strokeWidth={2.25} />
            </span>
          ) : null}
        </div>
      </div>
    </>
  );

  const className = cn("city-ticket grid", featured && "city-featured");
  const style = { background: city.tint, color: city.ink };

  if (!city.live) {
    return (
      <div className={className} style={style}>
        {body}
      </div>
    );
  }
  return (
    <Link href={`/cities/${city.slug}`} className={className} style={style}>
      {body}
    </Link>
  );
}