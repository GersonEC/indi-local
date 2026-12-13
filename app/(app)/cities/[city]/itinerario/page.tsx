import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinationById, destinations } from "@/components/destinations/catalog";
import { ItineraryView } from "@/components/destinations/itinerary-view";

export function generateStaticParams() {
  return destinations.map((d) => ({ city: d.id }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]/itinerario">): Promise<Metadata> {
  const destination = destinationById((await params).city);
  if (!destination) return {};
  return {
    title: `Il tuo itinerario per ${destination.name} · INDI`,
    description: `Un itinerario giorno per giorno tra ${destination.cities.join(", ")}, con i posti dei locals.`,
  };
}

export default function ItineraryPage({ params }: PageProps<"/cities/[city]/itinerario">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Itinerary params={params} />
    </Suspense>
  );
}

async function Itinerary({ params }: Pick<PageProps<"/cities/[city]/itinerario">, "params">) {
  const { city } = await params;
  if (!destinationById(city)) notFound();
  return <ItineraryView id={city} />;
}
