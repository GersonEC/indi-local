import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CITIES, cityData } from "@/components/milano/city-data";
import { CityItinerary } from "@/components/milano/itinerary-view";

export function generateStaticParams() {
  return CITIES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]/itinerario">): Promise<Metadata> {
  const city = cityData((await params).city);
  if (!city) return {};
  return {
    title: `Il tuo itinerario · INDI ${city.name}`,
    description: `Le tappe che hai scelto a ${city.name} e i locals che te le consigliano.`,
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
  if (!cityData(city)) notFound();
  return <CityItinerary key={city} slug={city} />;
}
