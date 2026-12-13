import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinationById, destinations } from "@/components/destinations/catalog";
import { ItineraryThanks } from "@/components/destinations/checkout";

export function generateStaticParams() {
  return destinations.map((d) => ({ city: d.id }));
}

export const metadata: Metadata = { title: "Grazie · INDI", robots: { index: false } };

export default function ThanksPage({ params }: PageProps<"/cities/[city]/itinerario/grazie">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Thanks params={params} />
    </Suspense>
  );
}

async function Thanks({ params }: Pick<PageProps<"/cities/[city]/itinerario/grazie">, "params">) {
  const { city } = await params;
  if (!destinationById(city)) notFound();
  return <ItineraryThanks id={city} />;
}
