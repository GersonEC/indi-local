import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { destinations, localsOf } from "@/components/destinations/catalog";
import { MeetingThanks } from "@/components/destinations/checkout";

export function generateStaticParams() {
  return destinations.flatMap((d) => localsOf(d.id).map((local) => ({ city: d.id, local: local.id })));
}

export const metadata: Metadata = { title: "Grazie · INDI", robots: { index: false } };

export default function MeetingThanksPage({ params }: PageProps<"/cities/[city]/[local]/incontro/grazie">) {
  return (
    <Suspense fallback={<div className="flex-1 bg-background" />}>
      <Thanks params={params} />
    </Suspense>
  );
}

async function Thanks({ params }: Pick<PageProps<"/cities/[city]/[local]/incontro/grazie">, "params">) {
  const { city, local } = await params;
  if (!localsOf(city).some((item) => item.id === local)) notFound();
  return <MeetingThanks destinationId={city} localId={local} />;
}
