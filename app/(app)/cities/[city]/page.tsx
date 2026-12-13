import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cities, liveCity } from "@/components/cities/cities";
import { destinationById, destinations } from "@/components/destinations/catalog";
import { DestinationMap } from "@/components/destinations/destination-map";
import { MilanoLocals } from "@/components/milano/locals";

export function generateStaticParams() {
  return [...cities.filter((c) => c.live).map((c) => ({ city: c.slug })), ...destinations.map((d) => ({ city: d.id }))];
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]">): Promise<Metadata> {
  const slug = (await params).city;
  const destination = destinationById(slug);
  if (destination) {
    return {
      title: `${destination.name} · INDI`,
      description: `I posti e i locals di ${destination.name}, su una mappa: ${destination.cities.join(", ")}.`,
    };
  }
  const city = liveCity(slug);
  if (!city) return {};
  return { title: `${city.name} · INDI`, description: `I locals di ${city.name} e i loro posti, su una mappa.` };
}

export default function CityPage({ params }: PageProps<"/cities/[city]">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <SavedCity params={params} />
    </Suspense>
  );
}

async function SavedCity({ params }: Pick<PageProps<"/cities/[city]">, "params">) {
  const slug = (await params).city;
  if (destinationById(slug)) return <DestinationMap id={slug} />;
  const city = liveCity(slug);
  if (!city) notFound();
  return <MilanoLocals city={city.name} />;
}
