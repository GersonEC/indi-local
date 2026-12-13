import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinations, localsOf } from "@/components/destinations/catalog";
import { MeetingCheckout } from "@/components/destinations/checkout";

export function generateStaticParams() {
  return destinations.flatMap((d) => localsOf(d.id).map((local) => ({ city: d.id, local: local.id })));
}

export const metadata: Metadata = { title: "Organizza un incontro · INDI", robots: { index: false } };

export default function MeetingPage({ params }: PageProps<"/cities/[city]/[local]/incontro">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Meeting params={params} />
    </Suspense>
  );
}

async function Meeting({ params }: Pick<PageProps<"/cities/[city]/[local]/incontro">, "params">) {
  const { city, local } = await params;
  if (!localsOf(city).some((item) => item.id === local)) notFound();
  return <MeetingCheckout destinationId={city} localId={local} />;
}
