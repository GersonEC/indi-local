import type { Metadata } from "next";
import { cities } from "@/components/cities/cities";
import { Ticket } from "@/components/cities/ticket";

export const metadata: Metadata = {
  title: "Città · INDI",
  description: "Le città italiane raccontate da chi ci vive.",
};

export default function Cities() {
  const [first, ...rest] = [...cities].sort((a, b) => Number(b.live) - Number(a.live));
  return (
    <div className="mx-auto w-full max-w-[64rem] px-5 pt-10 pb-20 md:pt-16">
      <span className="block text-[11px] font-medium tracking-[0.06em] text-muted-foreground uppercase">Italia</span>
      <h1 className="mt-2 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance md:text-6xl">Dove si va?</h1>
      <p className="mt-3 max-w-[48ch] text-lg leading-snug text-pretty text-muted-foreground">
        Ogni città te la raccontano i locals che ci vivono. Milano è aperta, le altre stanno arrivando.
      </p>

      <div className="mt-10">
        <Ticket city={first} featured />
      </div>

      <h2 className="mt-14 text-xl font-semibold tracking-[-0.01em]">Prossime fermate</h2>
      <ul className="mt-4 grid gap-5 lg:grid-cols-2">
        {rest.map((city) => (
          <li key={city.slug}>
            <Ticket city={city} />
          </li>
        ))}
      </ul>
    </div>
  );
}
