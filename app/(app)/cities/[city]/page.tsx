import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinationById } from "@/components/destinations/catalog";
import { CITIES, cityData } from "@/components/milano/city-data";
import { CityLocals } from "@/components/milano/locals";

export function generateStaticParams() {
  return CITIES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cities/[city]">): Promise<Metadata> {
  const city = cityData((await params).city);
  if (!city) return {};
  const destination = destinationById(city.slug);
  return {
    title: `${city.name} · INDI`,
    description: destination
      ? `I posti e i locals di ${city.name}, su una mappa: ${destination.cities.join(", ")}.`
      : `I locals di ${city.name} e i loro posti, su una mappa.`,
  };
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
  if (!cityData(slug)) notFound();
  return <CityLocals key={slug} slug={slug} />;
}
