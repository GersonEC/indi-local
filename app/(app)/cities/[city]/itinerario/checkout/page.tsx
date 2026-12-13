import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinationById, destinations } from "@/components/destinations/catalog";
import { ItineraryCheckout } from "@/components/destinations/checkout";

export function generateStaticParams() {
  return destinations.map((d) => ({ city: d.id }));
}

export const metadata: Metadata = { title: "Checkout · INDI", robots: { index: false } };

export default function CheckoutPage({ params }: PageProps<"/cities/[city]/itinerario/checkout">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Checkout params={params} />
    </Suspense>
  );
}

async function Checkout({ params }: Pick<PageProps<"/cities/[city]/itinerario/checkout">, "params">) {
  const { city } = await params;
  if (!destinationById(city)) notFound();
  return <ItineraryCheckout id={city} />;
}
