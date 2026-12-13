import type { Metadata } from "next";
import { cities } from "@/components/cities/cities";
import { Ticket } from "@/components/cities/ticket";
import { REGION_LABEL, destinations, ticketOf } from "@/components/destinations/catalog";

export const metadata: Metadata = {
  title: "Mete · INDI",
  description: "Le città italiane e i viaggi più lontani, raccontati da chi ci vive.",
};

export default function Cities() {
  const [first, ...rest] = [...cities].sort((a, b) => Number(b.live) - Number(a.live));
  const far = destinations.filter((d) => d.region === "extra_europa");
  return (
    <div className="mx-auto w-full max-w-[64rem] px-5 pt-10 pb-20 md:pt-16">
      <span className="block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">Mete</span>
      <h1 className="mt-2 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">Dove si va?</h1>
      <p className="mt-3 max-w-[48ch] text-lg leading-snug text-pretty text-muted-foreground">
        Ogni meta te la raccontano i locals che ci vivono. In Italia è aperta Milano; più lontano, {far.map((d) => d.name).join(", ")}.
      </p>

      <section aria-labelledby="italia" className="mt-12">
        <h2 id="italia" className="text-xl font-semibold tracking-[-0.01em]">
          {REGION_LABEL.italia}
        </h2>
        <div className="mt-4">
          <Ticket city={first} featured />
        </div>
        <h3 className="mt-10 text-base font-semibold text-muted-foreground">Prossime fermate</h3>
        <ul className="mt-4 grid gap-5 lg:grid-cols-2">
          {rest.map((city) => (
            <li key={city.slug}>
              <Ticket city={city} />
            </li>
          ))}
        </ul>
      </section>

      {far.length ? (
        <section aria-labelledby="extra-europa" className="mt-16">
          <h2 id="extra-europa" className="text-xl font-semibold tracking-[-0.01em]">
            {REGION_LABEL.extra_europa}
          </h2>
          <ul className="mt-4 grid gap-5 lg:grid-cols-2">
            {far.map((destination) => (
              <li key={destination.id}>
                <Ticket city={ticketOf(destination)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
